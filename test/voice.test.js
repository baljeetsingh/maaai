const test = require('node:test');
const assert = require('node:assert/strict');
const V = require('../public/js/voice.js');
const T = require('../public/js/tasks.js');
const R = require('../scripts/record-voices.js');

test('splits a line into sentences, keeping quotes and dots together', () => {
  assert.deepEqual(V.splitSentences('Step 2 of 8. Bada hara button dabaiye. Sahi hai?'),
    ['Step 2 of 8.', 'Bada hara button dabaiye.', 'Sahi hai?']);
  assert.deepEqual(V.splitSentences('हाँ, बोलिए। आप क्या करना चाहते हैं?'), ['हाँ, बोलिए।', 'आप क्या करना चाहते हैं?']);
  assert.deepEqual(V.splitSentences("Tap the box that says 'Where to?'."), ["Tap the box that says 'Where to?'."]);
  assert.deepEqual(V.splitSentences('Sun rahi hoon...'), ['Sun rahi hoon...']);
  assert.deepEqual(V.splitSentences(''), []);
});

test('clip keys are stable and depend on language and text', () => {
  assert.equal(V.hash('abc'), V.hash('abc'));
  assert.match(V.hash('abc'), /^[0-9a-f]{8}$/);
  assert.equal(V.clipKey('hi', 'सही है?'), V.clipKey('hi', ' सही  है? '));
  assert.notEqual(V.clipKey('hi', 'Sahi hai?'), V.clipKey('hinglish', 'Sahi hai?'));
  assert.match(V.clipKey('gu', 'હા.'), /^gu\/[0-9a-f]{8}$/);
});

test('plan: recorded clips first, then live voice, then the browser voice', () => {
  const clips = { [V.clipKey('hinglish', 'Sahi hai?')]: {}, [V.clipKey('hinglish', 'Haan, boliye.')]: {} };
  assert.deepEqual(V.planSpeech('Haan, boliye. Sahi hai?', 'hinglish', clips, true).map((s) => s.kind), ['clip', 'clip']);
  // A name is not recorded: with a key the whole line goes live, so it is one voice.
  assert.deepEqual(V.planSpeech('Naam: Kamla Patel. Sahi hai?', 'hinglish', clips, true).map((s) => s.kind), ['live']);
  // With no key: the clip where there is one, the browser voice for the rest.
  assert.deepEqual(V.planSpeech('Naam: Kamla Patel. Sahi hai?', 'hinglish', clips, false).map((s) => s.kind), ['browser', 'clip']);
  assert.deepEqual(V.planSpeech('Sahi hai?', 'hinglish', null, false).map((s) => s.kind), ['browser']);
});

test('the speech gate drops anything started before a cancel', () => {
  const g = V.createSpeechGate();
  const first = g.start();
  assert.ok(g.isCurrent(first));
  g.cancel();
  assert.equal(g.isCurrent(first), false);   // a slow fetch for this line must not play
  const second = g.start();
  assert.ok(g.isCurrent(second));
  assert.equal(g.isCurrent(first), false);
});

test('record list covers every fixed line in four languages, without user data', () => {
  const lines = R.collectLines(T);
  for (const lang of R.LANGS) assert.ok(lines.filter((l) => l.lang === lang).length > 100, lang);
  const has = (lang, text) => lines.some((l) => l.lang === lang && l.text === text);
  assert.ok(has('hinglish', 'Sahi hai?'));
  assert.ok(has('hi', 'स्टेप 3, कुल 8।'));
  assert.ok(has('en', 'The fare is 120 rupees, paid to RideNow.'));
  assert.ok(has('gu', 'બહુ સરસ.'));
  assert.ok(lines.every((l) => !/[{}]/.test(l.text)));
  // No half lines from empty slots, like "Step  of ." or "Naam: ."
  assert.ok(lines.every((l) => !/\b(of|Naam|Name):?\s*[.?]$|Step\s+of/.test(l.text)), 'no empty-slot lines');
  assert.equal(new Set(lines.map((l) => l.key)).size, lines.length);
});

test('manifest plan records new or changed lines and removes old ones', () => {
  const specs = [{ key: 'hi/a', sig: '1' }, { key: 'hi/b', sig: '2' }, { key: 'hi/c', sig: '3' }];
  const manifest = { clips: { 'hi/a': { sig: '1' }, 'hi/b': { sig: 'old' }, 'hi/gone': { sig: '9' } } };
  const p = R.plan(specs, manifest);
  assert.deepEqual(p.keep.map((s) => s.key), ['hi/a']);
  assert.deepEqual(p.record.map((s) => s.key), ['hi/b', 'hi/c']);
  assert.deepEqual(p.remove, ['hi/gone']);
  // A missing file is recorded again even if the manifest has it.
  assert.deepEqual(R.plan(specs.slice(0, 1), manifest, () => false).record.map((s) => s.key), ['hi/a']);
});

test('clip signature changes when the spoken text or voice changes', () => {
  const line = { key: 'hinglish/x', lang: 'hinglish', text: 'Sahi hai?' };
  const a = R.clipSpec(line);
  assert.equal(a.spoken, 'सही है?');
  assert.equal(a.voice, 'shimmer');
  assert.notEqual(R.clipSpec(line, 'nova').sig, a.sig);
  assert.equal(R.clipSpec(line).sig, a.sig);
});

test('Gujarati is spoken with Gujarati number words', () => {
  assert.equal(T.speechText('સ્ટેપ 2, કુલ 8.', 'gu'), 'સ્ટેપ બે, કુલ આઠ.');
  assert.equal(T.phrase('greet', 'gu'), 'હા, બોલો. તમારે શું કરવું છે?');
  assert.equal(T.TASKS.ride.steps[3].say({ place: 'market' }).gu, "લિસ્ટમાં 'Main Market' દબાવો.");
});

test('batches keep one language per call and stay under the size limit', () => {
  const mk = (lang, n) => ({ lang, voice: 'shimmer', spoken: 'x'.repeat(n) });
  const b = R.batches([mk('hi', 400), mk('hi', 400), mk('hi', 400), mk('gu', 10)], 1000, 30);
  assert.deepEqual(b.map((g) => [g.lang, g.items.length]), [['hi', 2], ['hi', 1], ['gu', 1]]);
  assert.equal(R.batches(Array.from({ length: 70 }, () => mk('en', 5)), 5000, 30).length, 3);
});

test('cut points follow the text, in pauses, preferring long ones', () => {
  const silences = [
    { start: 0, end: 0.2 },        // at the very start: ignored
    { start: 1.0, end: 1.2 },      // short comma pause inside line 1
    { start: 2.0, end: 3.4 },      // between lines 1 and 2
    { start: 4.4, end: 4.6 },      // comma pause inside line 2
    { start: 5.0, end: 6.2 },      // between lines 2 and 3
    { start: 7.9, end: 8.0 }       // at the end: ignored
  ];
  assert.deepEqual(R.cutPoints(silences, 3, 8, [10, 10, 10]), [[0, 2.7], [2.7, 5.6], [5.6, 8]]);
  // Short pauses only: the ones closest to where each line should end still win.
  const short = [{ start: 1.3, end: 1.45 }, { start: 2.6, end: 2.75 }, { start: 3.5, end: 3.6 }, { start: 5.4, end: 5.55 }];
  const p = R.cutPoints(short, 3, 8, [10, 10, 10]);
  assert.deepEqual(p.map(([a]) => Math.round(a * 100) / 100), [0, 2.68, 5.48]);
  assert.equal(R.cutPoints(silences, 7, 8), null);           // not enough pauses: do not guess
  assert.deepEqual(R.cutPoints([], 1, 3), [[0, 3]]);
});

test('cuts are checked against the text length', () => {
  assert.ok(R.cutsLookRight([[0, 2], [2, 4.2]], [20, 22]));
  assert.equal(R.cutsLookRight([[0, 0.3], [0.3, 4.2]], [20, 22]), false);
});

test('a clip far too short or long is dropped with its neighbours', () => {
  const rows = [1, 2, 3, 4, 5, 6].map((i) => ({ key: 'k' + i, seconds: 1, chars: 12 }));
  rows[3].seconds = 0.4;   // a bad cut: too short for its text
  assert.deepEqual(R.suspectClips(rows), ['k3', 'k4', 'k5']);
  assert.deepEqual(R.suspectClips(rows.map((r) => ({ ...r, seconds: 1 }))), []);
});
