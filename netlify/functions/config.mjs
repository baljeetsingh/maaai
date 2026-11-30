// Netlify function: which voice mode to use. The key never reaches the browser.
import whisper from '../../lib/whisper.js';

export default async () => {
  const on = !!whisper.ownKey(process.env);
  return Response.json(
    { whisper: on, tts: on, message: on ? 'Whisper is on.' : 'Whisper key not set. Using the browser voice instead.' },
    { headers: { 'Cache-Control': 'no-store' } }
  );
};

export const config = { path: '/api/config' };
