/*
 * OpenAI Whisper helpers. The pure part (summarizeWhisper, isKeySet) has no I/O.
 * transcribe() takes the key and fetch as arguments, so it can be tested and reused.
 */

// A prompt in the scripts we expect nudges Whisper to keep Hindi in Devanagari
// and Hinglish in Latin, instead of switching to Urdu script.
const WHISPER_PROMPT =
  'Mujhe pension ka form bharna hai. मेरा नाम कमला पटेल है। Book a ride to the railway station. ' +
  'Mera number 98765 43210 hai. 10 March 1960.';

function isKeySet(key) {
  if (!key || typeof key !== 'string') return false;
  const k = key.trim();
  return k.length > 20 && !/^(your|sk-xxx|changeme|placeholder)/i.test(k);
}

// The OpenAI key to use, or '' if none. Netlify's AI Gateway puts its own
// OPENAI_API_KEY into every function (with an OPENAI_BASE_URL on netlify).
// That key is not ours and does not reach Whisper, so we ignore it.
function ownKey(env) {
  const e = env || {};
  if (/netlify/i.test(String(e.OPENAI_BASE_URL || ''))) return '';
  return isKeySet(e.OPENAI_API_KEY) ? e.OPENAI_API_KEY : '';
}

// Reduce Whisper's verbose_json to the few signals MAAai uses.
function summarizeWhisper(json) {
  const segs = Array.isArray(json && json.segments) ? json.segments : [];
  const text = String((json && json.text) || '').trim();
  const avgLogprob = segs.length
    ? segs.reduce((sum, s) => sum + (Number(s.avg_logprob) || 0), 0) / segs.length
    : null;
  const noSpeechProb = segs.length
    ? Math.max(...segs.map((s) => Number(s.no_speech_prob) || 0))
    : (text ? 0 : 1);
  return {
    text,
    language: (json && json.language) || null,
    avgLogprob,
    noSpeechProb,
    // exp(avg_logprob) gives a rough 0..1 confidence: -0.6 is about 0.55, -1.2 is about 0.3.
    confidence: avgLogprob === null ? null : Math.exp(avgLogprob)
  };
}

function extFor(contentType) {
  const t = String(contentType || '');
  if (t.includes('mp4') || t.includes('m4a')) return 'mp4';
  if (t.includes('ogg')) return 'ogg';
  if (t.includes('wav')) return 'wav';
  if (t.includes('mpeg')) return 'mp3';
  return 'webm';
}

async function transcribe({ audio, contentType, apiKey, fetchImpl = fetch, timeoutMs = 15000 }) {
  const form = new FormData();
  form.append('file', new Blob([audio], { type: contentType || 'audio/webm' }), `speech.${extFor(contentType)}`);
  form.append('model', 'whisper-1');
  form.append('response_format', 'verbose_json');
  form.append('prompt', WHISPER_PROMPT);

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetchImpl('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      signal: ctrl.signal
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      const err = new Error(`Whisper error ${res.status}`);
      err.status = res.status;
      err.detail = body.slice(0, 300);
      throw err;
    }
    return summarizeWhisper(await res.json());
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { WHISPER_PROMPT, isKeySet, ownKey, summarizeWhisper, extFor, transcribe };
