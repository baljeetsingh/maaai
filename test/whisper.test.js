const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../lib/whisper.js');

test('key check ignores blanks and placeholders', () => {
  assert.equal(W.isKeySet(''), false);
  assert.equal(W.isKeySet(undefined), false);
  assert.equal(W.isKeySet('your-openai-key-here'), false);
  assert.equal(W.isKeySet('test-key-' + 'a'.repeat(30)), true);
});

test('summarizes verbose_json into confidence signals', () => {
  const s = W.summarizeWhisper({
    text: ' Mujhe pension ka form bharna hai ',
    language: 'hindi',
    segments: [
      { avg_logprob: -0.2, no_speech_prob: 0.01 },
      { avg_logprob: -0.4, no_speech_prob: 0.05 }
    ]
  });
  assert.equal(s.text, 'Mujhe pension ka form bharna hai');
  assert.equal(s.language, 'hindi');
  assert.ok(Math.abs(s.avgLogprob + 0.3) < 1e-9);
  assert.equal(s.noSpeechProb, 0.05);
  assert.ok(s.confidence > 0.7 && s.confidence < 0.8);
});

test('empty result counts as no speech', () => {
  const s = W.summarizeWhisper({ text: '' });
  assert.equal(s.noSpeechProb, 1);
  assert.equal(s.confidence, null);
});

test('transcribe sends the audio and maps errors', async () => {
  let seen;
  const okFetch = async (url, opts) => {
    seen = { url, opts };
    return { ok: true, json: async () => ({ text: 'hello', segments: [{ avg_logprob: -0.1, no_speech_prob: 0 }] }) };
  };
  const r = await W.transcribe({ audio: Buffer.from('x'), contentType: 'audio/webm', apiKey: 'k', fetchImpl: okFetch });
  assert.equal(r.text, 'hello');
  assert.match(seen.url, /audio\/transcriptions$/);
  assert.equal(seen.opts.headers.Authorization, 'Bearer k');

  const badFetch = async () => ({ ok: false, status: 401, text: async () => 'bad key' });
  await assert.rejects(
    W.transcribe({ audio: Buffer.from('x'), apiKey: 'k', fetchImpl: badFetch }),
    (e) => e.status === 401
  );
});

test('vercel config function reports key not set', () => {
  delete process.env.OPENAI_API_KEY;
  const fn = require('../api/config.js');
  let status, body;
  const res = { setHeader() {}, status(s) { status = s; return this; }, json(b) { body = b; } };
  fn({}, res);
  assert.equal(status, 200);
  assert.equal(body.whisper, false);
});

test('vercel transcribe function says key not set', async () => {
  delete process.env.OPENAI_API_KEY;
  const fn = require('../api/transcribe.js');
  let status, body;
  const res = { status(s) { status = s; return this; }, json(b) { body = b; } };
  await fn({ method: 'POST', headers: {}, body: Buffer.from('x') }, res);
  assert.equal(status, 503);
  assert.equal(body.error, 'key not set');
});

test('netlify config function reports key not set', async () => {
  delete process.env.OPENAI_API_KEY;
  const { default: fn, config } = await import('../netlify/functions/config.mjs');
  assert.equal(config.path, '/api/config');
  const res = await fn();
  assert.equal(res.status, 200);
  assert.equal((await res.json()).whisper, false);
});

test('netlify transcribe function says key not set', async () => {
  delete process.env.OPENAI_API_KEY;
  const { default: fn, config } = await import('../netlify/functions/transcribe.mjs');
  assert.equal(config.path, '/api/transcribe');
  const res = await fn(new Request('http://x/api/transcribe', { method: 'POST', body: 'x' }));
  assert.equal(res.status, 503);
  assert.equal((await res.json()).error, 'key not set');
});

test('ignores the key Netlify AI Gateway injects', () => {
  const k = 'test-key-' + 'a'.repeat(30);
  assert.equal(W.ownKey({ OPENAI_API_KEY: k }), k);
  assert.equal(W.ownKey({ OPENAI_API_KEY: k, OPENAI_BASE_URL: 'https://x.netlify.app/.netlify/ai/' }), '');
  assert.equal(W.ownKey({}), '');
});

test('netlify functions say key not set when only the gateway key exists', async () => {
  process.env.OPENAI_API_KEY = 'test-key-' + 'b'.repeat(30);
  process.env.OPENAI_BASE_URL = 'https://site.netlify.app/.netlify/ai';
  const { default: cfg } = await import('../netlify/functions/config.mjs');
  assert.equal((await (await cfg()).json()).whisper, false);
  const { default: tr } = await import('../netlify/functions/transcribe.mjs');
  const res = await tr(new Request('http://x/api/transcribe', { method: 'POST', body: 'x' }));
  assert.equal(res.status, 503);
  delete process.env.OPENAI_API_KEY; delete process.env.OPENAI_BASE_URL;
});
