const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../public/js/prefs.js');

function fakeStore(init) {
  const m = new Map(Object.entries(init || {}));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    dump: () => Object.fromEntries(m)
  };
}

test('every switch is on by default', () => {
  const p = P.createPrefs(fakeStore());
  assert.deepEqual(p.all(), { dim: true, ripple: true, confetti: true, autoListen: true, speak: true, rightPanel: true });
  assert.equal(p.isSaved(), false);
});

test('reduced motion turns only the motion switches off', () => {
  const p = P.createPrefs(fakeStore(), { reducedMotion: true });
  assert.equal(p.get('ripple'), false);
  assert.equal(p.get('confetti'), false);
  assert.equal(p.get('dim'), true);
  assert.equal(p.get('speak'), true);
});

test('a choice is saved and read back', () => {
  const store = fakeStore();
  P.createPrefs(store).set('speak', false);
  const again = P.createPrefs(store);
  assert.equal(again.get('speak'), false);
  assert.equal(again.get('dim'), true);
  assert.equal(again.isSaved(), true);
});

test('a saved choice beats reduced motion', () => {
  const store = fakeStore();
  P.createPrefs(store).set('ripple', true);
  assert.equal(P.createPrefs(store, { reducedMotion: true }).get('ripple'), true);
});

test('unknown keys and bad values are ignored', () => {
  const store = fakeStore({ [P.KEY]: JSON.stringify({ dim: 'no', hack: true, confetti: false }) });
  const p = P.createPrefs(store);
  assert.equal(p.get('dim'), true);
  assert.equal(p.get('confetti'), false);
  assert.equal(p.all().hack, undefined);
  assert.equal(p.set('hack', true), false);
});

test('broken JSON or a throwing store falls back to defaults', () => {
  assert.equal(P.createPrefs(fakeStore({ [P.KEY]: '{oops' })).get('dim'), true);
  const throwing = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() {} };
  const p = P.createPrefs(throwing);
  assert.equal(p.get('speak'), true);
  assert.doesNotThrow(() => p.set('speak', false));
  assert.equal(p.get('speak'), false);
  assert.equal(P.createPrefs(null).get('autoListen'), true);
});

test('onChange fires and reset clears the store', () => {
  const store = fakeStore();
  const p = P.createPrefs(store);
  const seen = [];
  p.onChange((k, v) => seen.push([k, v]));
  p.set('rightPanel', false);
  assert.deepEqual(seen, [['rightPanel', false]]);
  p.reset();
  assert.equal(p.get('rightPanel'), true);
  assert.deepEqual(store.dump(), {});
});
