/*
 * Natural voice out with OpenAI text to speech.
 * The pure part (speechRequest) builds the request body with no I/O.
 * speak() takes the key and fetch as arguments, so it can be tested and reused.
 */

const TTS_MODEL = 'gpt-4o-mini-tts';
const TTS_VOICE = 'coral';         // English
const HINDI_VOICE = 'shimmer';     // Hindi, Hinglish and Gujarati: clearest Hindi in our tests (docs/voice-options.md)
const VOICES = ['alloy', 'ash', 'ballad', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer', 'verse'];
const MAX_CHARS = 600;

// How the voice should sound. Warm and slow, like a patient daughter helping her mother.
// Hindi and Hinglish text arrives in Devanagari (see speechText in public/js/tasks.js),
// so the model reads it as Hindi, not as English words with an accent.
const WARM = 'Tone: warm, calm and patient, like a caring daughter helping her elderly mother. ' +
  'Pace: slow and clear, with a small pause after each sentence. Never rushed, never robotic.';
const STYLE = {
  hi: 'Accent: a native Hindi speaker from North India, like a friendly woman from Delhi or Lucknow. ' +
    'Speak natural, everyday spoken Hindi with correct Hindi pronunciation. ' +
    'Do not sound like an English speaker reading Hindi. ' + WARM,
  hinglish: 'Accent: a native Hindi speaker from North India, like a friendly woman from Delhi. ' +
    'Speak natural Hinglish, the way people talk at home in India. Hindi words get correct Hindi pronunciation. ' +
    'English words like form, button, screen and OTP are said the Indian way. ' +
    'Do not sound like an English speaker reading Hindi. ' + WARM,
  gu: 'Accent: a native Gujarati speaker from Ahmedabad, like a friendly woman talking to her mother. ' +
    'Speak natural, everyday spoken Gujarati with correct Gujarati pronunciation, not Hindi and not English. ' +
    'English words like form, button and OTP are said the Indian way. ' + WARM,
  en: 'Accent: Indian English, like an educated woman from Delhi. Gentle and clear. ' + WARM
};

function styleKey(lang) {
  return lang === 'hi' || lang === 'hinglish' || lang === 'gu' ? lang : 'en';
}

function speechRequest(text, lang, slow, voice) {
  const t = String(text || '').trim().slice(0, MAX_CHARS);
  if (!t) return null;
  const style = STYLE[styleKey(lang)] + (slow ? ' Speak even more slowly than usual.' : '');
  const v = VOICES.includes(voice) ? voice : (styleKey(lang) === 'en' ? TTS_VOICE : HINDI_VOICE);
  return { model: TTS_MODEL, voice: v, input: t, instructions: style, response_format: 'mp3' };
}

async function speak({ text, lang, slow, voice, apiKey, fetchImpl = fetch, timeoutMs = 15000 }) {
  const body = speechRequest(text, lang, slow, voice);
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

module.exports = { TTS_MODEL, TTS_VOICE, HINDI_VOICE, VOICES, MAX_CHARS, STYLE, speechRequest, speak };
