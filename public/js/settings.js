/*
 * MAAai settings card: wires the on/off switches to the saved preferences (prefs.js)
 * and turns them into body classes the CSS reads. guide.js asks window.MAAprefs for
 * the voice switches (speak, autoListen) and confetti.
 */
(function () {
  'use strict';

  let store = null;
  try { store = window.localStorage; } catch (e) { /* blocked storage: choices last for this visit only */ }
  let reduced = false;
  try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* old browser */ }

  const prefs = window.MomPrefs.createPrefs(store, { reducedMotion: reduced });
  window.MAAprefs = prefs;

  const CLASS_FOR = { dim: 'pref-no-dim', ripple: 'pref-no-motion', rightPanel: 'pref-no-right' };

  function apply() {
    Object.keys(CLASS_FOR).forEach((k) => document.body.classList.toggle(CLASS_FOR[k], !prefs.get(k)));
    document.querySelectorAll('.sw[data-pref]').forEach((b) => {
      b.setAttribute('aria-checked', String(!!prefs.get(b.dataset.pref)));
    });
  }

  function open(on) {
    const card = document.getElementById('settings-card');
    const btn = document.getElementById('open-settings');
    if (!card || !btn) return;
    card.hidden = !on;
    btn.setAttribute('aria-expanded', String(on));
    card.closest('.panel').classList.toggle('show-settings', on);
    if (on) card.querySelector('.sw').focus();
    else btn.focus();
  }

  function init() {
    apply();
    prefs.onChange(apply);
    const note = document.getElementById('motion-note');
    if (note) note.hidden = !(reduced && !prefs.isSaved());
    const btn = document.getElementById('open-settings');
    if (btn) btn.addEventListener('click', () => open(btn.getAttribute('aria-expanded') !== 'true'));
    const done = document.getElementById('close-settings');
    if (done) done.addEventListener('click', () => open(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !document.getElementById('settings-card').hidden) open(false);
    });
    document.querySelectorAll('.sw[data-pref]').forEach((b) => {
      b.addEventListener('click', () => prefs.set(b.dataset.pref, b.getAttribute('aria-checked') !== 'true'));
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
