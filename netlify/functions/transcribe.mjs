// Netlify function: forwards recorded audio to OpenAI Whisper. Same logic as server.js.
import whisper from '../../lib/whisper.js';

export default async (req) => {
  if (req.method !== 'POST') return Response.json({ error: 'method', message: 'Use POST.' }, { status: 405 });
  const key = process.env.OPENAI_API_KEY;
  if (!whisper.isKeySet(key)) {
    return Response.json({ error: 'key not set', message: 'OPENAI_API_KEY is not set.' }, { status: 503 });
  }
  const audio = Buffer.from(await req.arrayBuffer());
  if (!audio.length) return Response.json({ error: 'empty', message: 'No audio was sent.' }, { status: 400 });
  try {
    const out = await whisper.transcribe({ audio, contentType: req.headers.get('content-type'), apiKey: key });
    return Response.json(out);
  } catch (err) {
    const timeout = err.name === 'AbortError';
    console.error('transcribe failed:', err.status || '', err.message);
    return Response.json(
      { error: timeout ? 'timeout' : 'upstream', message: timeout ? 'Speech service took too long.' : 'Speech service failed.' },
      { status: timeout ? 504 : 502 }
    );
  }
};

export const config = { path: '/api/transcribe' };
