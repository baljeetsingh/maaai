// Netlify function: natural voice with OpenAI text to speech. Same logic as server.js.
import whisper from '../../lib/whisper.js';
import tts from '../../lib/tts.js';

export default async (req) => {
  if (req.method !== 'POST') return Response.json({ error: 'method', message: 'Use POST.' }, { status: 405 });
  const key = whisper.ownKey(process.env);
  if (!key) return Response.json({ error: 'key not set', message: 'OPENAI_API_KEY is not set.' }, { status: 503 });
  const { text, lang, slow } = await req.json().catch(() => ({}));
  try {
    const audio = await tts.speak({ text, lang, slow, voice: process.env.OPENAI_TTS_VOICE, apiKey: key });
    return new Response(audio, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('speak failed:', err.status || '', err.message);
    return Response.json({ error: 'upstream', message: 'Voice service failed.' }, { status: err.status === 400 ? 400 : 502 });
  }
};

export const config = { path: '/api/speak' };
