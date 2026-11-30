/**
 * A small accessibility tree, built the way Android's AccessibilityService sees a screen:
 * each node has a role, a label, flags (clickable, editable, sensitive) and bounds.
 *
 * snapshot(root, frame) reads the DOM (the plumbing).
 * isHidden(), prune(), findByLabel(), toModelInput() are pure and tested in Node.
 * In the real Android app, snapshot() is replaced by the AccessibilityNodeInfo tree.
 */
(function (root) {
  'use strict';

  const MAX_NODES = 80;
  const SENSITIVE = /\b(otp|pin|password|passcode|cvv|card number|upi)\b/i;

  /**
   * True if a screen reader would skip this element: the hidden attribute, aria-hidden,
   * inert, or display none / visibility hidden on it or any parent.
   * Works on real DOM elements and on plain test objects with the same fields.
   * @param {Element} el
   * @param {(el: Element) => {display?: string, visibility?: string}|null} [styleOf]
   *   how to read the computed style. Default: getComputedStyle when it exists.
   * @returns {boolean}
   */
  function isHidden(el, styleOf) {
    const read = styleOf || (typeof getComputedStyle === 'function' ? getComputedStyle : null);
    for (let n = el; n && n.getAttribute; n = n.parentElement) {
      if (n.hidden || n.getAttribute('aria-hidden') === 'true' || n.getAttribute('inert') !== null) return true;
      const st = read ? read(n) : null;
      if (st && (st.display === 'none' || st.visibility === 'hidden')) return true;
    }
    return false;
  }

  function roleOf(el) {
    const tag = el.tagName;
    const type = (el.getAttribute('type') || '').toLowerCase();
    if (tag === 'INPUT' && type === 'range') return 'slider';
    if (tag === 'INPUT' && type === 'password') return 'password';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return 'textbox';
    if (tag === 'BUTTON' || el.getAttribute('role') === 'button') return 'button';
    return 'text';
  }

  /**
   * Plain text, like an Android content description: no emoji, single spaces.
   * @param {string} text
   * @returns {string}
   */
  function cleanLabel(text) {
    return String(text || '').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
  }

  function labelOf(el) {
    const aria = el.getAttribute('aria-label');
    if (aria) return aria;
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
      const lab = el.closest('label');
      const own = lab ? Array.from(lab.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ') : '';
      return (own || el.getAttribute('placeholder') || '').trim();
    }
    return cleanLabel(el.innerText || el.textContent || '');
  }

  /**
   * Read the screen (browser only). Hidden and aria-hidden elements are skipped.
   * @param {Element} rootEl the phone screen
   * @param {DOMRect} [frame] the phone's box, so bounds are screen coordinates
   * @returns {Array<object>} raw nodes: id, role, label, clickable, editable, sensitive,
   *   value, bounds [x, y, w, h], visible
   */
  function snapshot(rootEl, frame) {
    const f = frame || rootEl.getBoundingClientRect();
    const raw = [];
    rootEl.querySelectorAll('[data-id]').forEach((el) => {
      if (isHidden(el)) return;
      const r = el.getBoundingClientRect();
      const role = roleOf(el);
      const label = labelOf(el).slice(0, 60);
      const editable = role === 'textbox' || role === 'password' || role === 'slider';
      raw.push({
        id: el.dataset.id,
        role,
        label,
        clickable: !el.disabled,
        editable,
        sensitive: role === 'password' || (editable && SENSITIVE.test(label)),
        value: editable ? String(el.value || '') : undefined,
        bounds: [Math.round(r.left - f.left), Math.round(r.top - f.top), Math.round(r.width), Math.round(r.height)],
        visible: r.width > 0 && r.height > 0 && r.bottom > f.top && r.top < f.bottom && r.right > f.left && r.left < f.right
      });
    });
    return raw;
  }

  const hasSize = (n) => Array.isArray(n.bounds) && n.bounds.length === 4 && n.bounds[2] > 0 && n.bounds[3] > 0;

  /**
   * Keep what a model needs: visible, has size, and is clickable or has text.
   * Never keeps secret values. Drops nodes marked hidden and repeated ids (first one wins).
   * @param {Array<object>} raw nodes from snapshot()
   * @param {number|{max?: number, order?: 'dom'|'reading'}} [opts] a number is the max
   *   node count (default 80). order 'reading' sorts top to bottom, then left to right,
   *   like a screen reader. Default 'dom' keeps the page order.
   * @returns {Array<object>}
   */
  function prune(raw, opts) {
    const o = typeof opts === 'number' ? { max: opts } : (opts || {});
    const limit = o.max || MAX_NODES;
    const seen = new Set();
    let list = (raw || []).filter((n) => {
      if (!n || !n.visible || n.hidden || !hasSize(n) || !(n.clickable || n.label)) return false;
      if (seen.has(n.id)) return false;
      seen.add(n.id);
      return true;
    });
    if (o.order === 'reading') {
      // Stable: nodes on the same row keep their page order when x is equal too.
      list = list.map((n, i) => ({ n, i }))
        .sort((a, b) => (a.n.bounds[1] - b.n.bounds[1]) || (a.n.bounds[0] - b.n.bounds[0]) || (a.i - b.i))
        .map((x) => x.n);
    }
    return list
      .slice(0, limit)
      .map((n) => {
        const out = { id: n.id, role: n.role, label: n.label, clickable: n.clickable, bounds: n.bounds };
        if (n.editable) out.value = n.sensitive ? (n.value ? '[hidden]' : '') : n.value;
        if (n.sensitive) out.sensitive = true;
        return out;
      });
  }

  const norm = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();

  // A better match wins. On a tie: a clickable node, then the shorter (more exact) label.
  function better(a, b) {
    if (a.score !== b.score) return a.score > b.score;
    if (!!a.node.clickable !== !!b.node.clickable) return !!a.node.clickable;
    return a.len < b.len;
  }

  /**
   * Find the node whose label best matches some words ("Apply for Pension", "where to").
   * @param {Array<object>} nodes pruned nodes
   * @param {string} text what the person or the step calls the button
   * @returns {object|null} the best node, or null
   */
  function findByLabel(nodes, text) {
    const want = norm(text);
    if (!want) return null;
    let best = null;
    for (const n of nodes || []) {
      if (!n) continue;
      const have = norm(n.label);
      if (!have) continue;
      let score = 0;
      if (have === want) score = 3;
      else if (have.includes(want)) score = 2;
      else if (want.split(' ').every((w) => have.includes(w))) score = 1;
      const cand = { node: n, score, len: have.length };
      if (score && (!best || better(cand, best))) best = cand;
    }
    return best ? best.node : null;
  }

  /**
   * What the full product would send to the model for each step.
   * @param {{goal?: string, language?: string, history?: Array, nodes: Array<object>}} input
   * @returns {{user_goal: string, language: string, step_history: Array, screen_nodes: Array<object>}}
   */
  function toModelInput({ goal, language, history, nodes }) {
    return { user_goal: goal || '', language: language || 'en', step_history: history || [], screen_nodes: nodes };
  }

  const api = { snapshot, isHidden, prune, findByLabel, toModelInput, cleanLabel, MAX_NODES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MomA11y = api;
})(typeof self !== 'undefined' ? self : this);
