/*
 * MAAai display and voice preferences: pure logic, no DOM.
 * The store is passed in (localStorage in the browser, a fake in tests), so this can move to a shared library.
 * Every switch is ON by default. If the OS asks for reduced motion, motion switches start OFF.
 * A saved choice always wins over the defaults.
 */
(function (root) {
  'use strict';

  const DEFAULTS = Object.freeze({
    dim: true,         // darken the screen around the orange ring
    ripple: true,      // ripple animation on the ring
    confetti: true,    // confetti when a task is done
    autoListen: true,  // turn the mic on after MAAai speaks
    speak: true,       // read replies out loud (captions always stay)
    rightPanel: true   // show the right side panel
  });
  const MOTION_KEYS = ['ripple', 'confetti'];
  const KEY = 'maaai.prefs.v1';

  function defaults(reducedMotion) {
    const d = Object.assign({}, DEFAULTS);
    if (reducedMotion) MOTION_KEYS.forEach((k) => { d[k] = false; });
    return d;
  }

  // Keep only known keys with true/false values. Anything else falls back to the base.
  function clean(raw, base) {
    const out = Object.assign({}, base);
    if (raw && typeof raw === 'object') {
      Object.keys(base).forEach((k) => { if (typeof raw[k] === 'boolean') out[k] = raw[k]; });
    }
    return out;
  }

  function readStore(store, key) {
    try { return store ? JSON.parse(store.getItem(key) || 'null') : null; } catch (e) { return null; }
  }

  function createPrefs(store, opts) {
    const o = opts || {};
    const key = o.key || KEY;
    const base = defaults(!!o.reducedMotion);
    const saved = readStore(store, key);
    let cur = clean(saved, base);
    const listeners = [];

    function save() {
      try { if (store) store.setItem(key, JSON.stringify(cur)); } catch (e) { /* private mode or full: keep in memory */ }
    }
    return {
      get: (k) => cur[k],
      all: () => Object.assign({}, cur),
      isSaved: () => saved !== null,
      set(k, v) {
        if (!Object.prototype.hasOwnProperty.call(base, k)) return false;
        cur[k] = !!v;
        save();
        listeners.forEach((fn) => fn(k, cur[k]));
        return true;
      },
      reset() {
        cur = Object.assign({}, base);
        try { if (store) store.removeItem(key); } catch (e) { /* ignore */ }
        listeners.forEach((fn) => fn(null, null));
      },
      onChange(fn) { listeners.push(fn); }
    };
  }

  const api = { DEFAULTS, MOTION_KEYS, KEY, defaults, clean, createPrefs };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MomPrefs = api;
})(typeof window !== 'undefined' ? window : globalThis);
