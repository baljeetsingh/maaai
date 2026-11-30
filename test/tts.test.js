const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../lib/tts.js');

test('builds a warm, slow speech request', () => {
  const r = T.speechRequest('  Aapka naam Kamla Patel. Sahi hai?  ', 'en', false);
  assert.equal(r.model, T.TTS_MODEL);
  assert.equal(r.input, 'Aapka naam Kamla Patel. Sahi hai?');
  assert.match(r.instructions, /Indian/);
  assert.equal(r.response_format, 'mp3');
  assert.match(T.speechRequest('नमस्ते', 'hi', true).instructions, /Hindi.*even more slowly/s);
  assert.equal(T.speechRequest('   ', 'en'), null);
  assert.equal(T.speechRequest('a'.repeat(2000), 'en').input.length, T.MAX_CHARS);
});

test('speak sends the request and maps errors', async () => {
  let seen;
  const ok = async (url, opts) => { seen = { url, opts }; return { ok: true, arrayBuffer: async () => new Uint8Array([1, 2]).buffer }; };
  const audio = await T.speak({ text: 'hello', lang: 'en', apiKey: 'k', fetchImpl: ok });
  assert.equal(audio.length, 2);
  assert.match(seen.url, /audio\/speech$/);
  assert.equal(JSON.parse(seen.opts.body).input, 'hello');
  const bad = async () => ({ ok: false, status: 429, text: async () => 'slow down' });
  await assert.rejects(T.speak({ text: 'hi', apiKey: 'k', fetchImpl: bad }), (e) => e.status === 429);
  await assert.rejects(T.speak({ text: '', apiKey: 'k', fetchImpl: ok }), (e) => e.status === 400);
});

test('speak endpoints say key not set without a key', async () => {
  delete process.env.OPENAI_API_KEY;
  const { default: fn, config } = await import('../netlify/functions/speak.mjs');
  assert.equal(config.path, '/api/speak');
  const res = await fn(new Request('http://x/api/speak', { method: 'POST', body: '{"text":"hi"}' }));
  assert.equal(res.status, 503);
  const v = require('../api/speak.js');
  let status;
  await v({ method: 'POST', body: { text: 'hi' } }, { status(s) { status = s; return this; }, json() {}, setHeader() {} });
  assert.equal(status, 503);
});

test('Hinglish and Hindi get a native Hindi speaker style', () => {
  const h = T.speechRequest('नाम: Kamla Patel। सही है?', 'hinglish', false);
  assert.match(h.instructions, /native Hindi speaker/);
  assert.match(h.instructions, /Hinglish/);
  assert.match(T.speechRequest('नमस्ते', 'hi').instructions, /native Hindi speaker/);
  assert.doesNotMatch(T.speechRequest('Hello', 'en').instructions, /Hinglish/);
});

test('voice can be chosen, unknown voices fall back to the default', () => {
  assert.equal(T.speechRequest('hi', 'en', false, 'sage').voice, 'sage');
  assert.equal(T.speechRequest('hi', 'en', false, 'robot').voice, T.TTS_VOICE);
  assert.equal(T.speechRequest('hi', 'en').voice, T.TTS_VOICE);
  assert.equal(T.speechRequest('नमस्ते', 'hinglish').voice, T.HINDI_VOICE);
});
