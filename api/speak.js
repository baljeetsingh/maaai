// Vercel function: natural voice with OpenAI text to speech. Same logic as server.js.
const { isKeySet } = require('../lib/whisper');
const tts = require('../lib/tts');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method', message: 'Use POST.' });
  const key = process.env.OPENAI_API_KEY;
  if (!isKeySet(key)) return res.status(503).json({ error: 'key not set', message: 'OPENAI_API_KEY is not set.' });
  const { text, lang, slow } = req.body || {};
  try {
    const audio = await tts.speak({ text, lang, slow, voice: process.env.OPENAI_TTS_VOICE, apiKey: key });
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(audio);
  } catch (err) {
    console.error('speak failed:', err.status || '', err.message);
    res.status(err.status === 400 ? 400 : 502).json({ error: 'upstream', message: 'Voice service failed.' });
  }
};
