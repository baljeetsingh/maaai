/*
 * A small accessibility tree, built the way Android's AccessibilityService sees a screen:
 * each node has a role, a label, flags (clickable, editable, sensitive) and bounds.
 *
 * snapshot(root, frame) reads the DOM (the plumbing).
 * prune(), findByLabel(), toModelInput() are pure and tested in Node.
 * In the real Android app, snapshot() is replaced by the AccessibilityNodeInfo tree.
 */
(function (root) {
  'use strict';

  const MAX_NODES = 80;
  const SENSITIVE = /\b(otp|pin|password|passcode|cvv|card number|upi)\b/i;

  function roleOf(el) {
    const tag = el.tagName;
    const type = (el.getAttribute('type') || '').toLowerCase();
    if (tag === 'INPUT' && type === 'range') return 'slider';
    if (tag === 'INPUT' && type === 'password') return 'password';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return 'textbox';
    if (tag === 'BUTTON' || el.getAttribute('role') === 'button') return 'button';
    return 'text';
  }

  // Plain text, like an Android content description: no emoji, single spaces.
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

  // Read the screen. frame is the phone's bounding box, so bounds are screen coordinates.
  function snapshot(rootEl, frame) {
    const f = frame || rootEl.getBoundingClientRect();
    const raw = [];
    rootEl.querySelectorAll('[data-id]').forEach((el) => {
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

  // Keep what a model needs: visible, has size, and is clickable or has text. Never keep secret values.
  function prune(raw, max) {
    const limit = max || MAX_NODES;
    return raw
      .filter((n) => n.visible && n.bounds[2] > 0 && n.bounds[3] > 0 && (n.clickable || n.label))
      .slice(0, limit)
      .map((n) => {
        const out = { id: n.id, role: n.role, label: n.label, clickable: n.clickable, bounds: n.bounds };
        if (n.editable) out.value = n.sensitive ? (n.value ? '[hidden]' : '') : n.value;
        if (n.sensitive) out.sensitive = true;
        return out;
      });
  }

  const norm = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();

  // Find the node whose label best matches some words ("Apply for Pension", "where to").
  function findByLabel(nodes, text) {
    const want = norm(text);
    if (!want) return null;
    let best = null;
    for (const n of nodes) {
      const have = norm(n.label);
      if (!have) continue;
      let score = 0;
      if (have === want) score = 3;
      else if (have.includes(want)) score = 2;
      else if (want.split(' ').every((w) => have.includes(w))) score = 1;
      if (score && (!best || score > best.score)) best = { node: n, score };
    }
    return best ? best.node : null;
  }

  // What the full product would send to the model for each step.
  function toModelInput({ goal, language, history, nodes }) {
    return { user_goal: goal || '', language: language || 'en', step_history: history || [], screen_nodes: nodes };
  }

  const api = { snapshot, prune, findByLabel, toModelInput, cleanLabel, MAX_NODES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MomA11y = api;
})(typeof self !== 'undefined' ? self : this);
