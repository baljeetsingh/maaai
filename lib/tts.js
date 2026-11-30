/*
 * Natural voice out with OpenAI text to speech.
 * The pure part (speechRequest) builds the request body with no I/O.
 * speak() takes the key and fetch as arguments, so it can be tested and reused.
 */

const TTS_MODEL = 'gpt-4o-mini-tts';
const TTS_VOICE = 'coral';
const MAX_CHARS = 600;

// How the voice should sound. Warm and slow, like a patient daughter helping her mother.
const STYLE = {
  hi: 'Speak in natural Hindi with an Indian accent. Warm, calm and patient, like a caring daughter helping her elderly mother. Speak slowly and clearly, with small pauses.',
  en: 'Speak in Indian English with a gentle Indian accent. If the words are Hinglish, say them the way people in India do. Warm, calm and patient, like a caring daughter helping her elderly mother. Speak slowly and clearly, with small pauses.'
};

function speechRequest(text, lang, slow) {
  const t = String(text || '').trim().slice(0, MAX_CHARS);
  if (!t) return null;
  const style = STYLE[lang === 'hi' ? 'hi' : 'en'] + (slow ? ' Speak even more slowly than usual.' : '');
  return { model: TTS_MODEL, voice: TTS_VOICE, input: t, instructions: style, response_format: 'mp3' };
}

async function speak({ text, lang, slow, apiKey, fetchImpl = fetch, timeoutMs = 15000 }) {
  const body = speechRequest(text, lang, slow);
  if (!body) {
    const err = new Error('empty text');
    err.status = 400;
    throw err;
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetchImpl('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      const err = new Error(`TTS error ${res.status}`);
      err.status = res.status;
      err.detail = detail.slice(0, 300);
      throw err;
    }
    return Buffer.from(await res.arrayBuffer());
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { TTS_MODEL, TTS_VOICE, MAX_CHARS, speechRequest, speak };
