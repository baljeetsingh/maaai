// Vercel function: which voice mode to use. The key never reaches the browser.
const { isKeySet } = require('../lib/whisper');

module.exports = (req, res) => {
  const on = isKeySet(process.env.OPENAI_API_KEY);
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    whisper: on,
    tts: on,
    message: on ? 'Whisper is on.' : 'Whisper key not set. Using the browser voice instead.'
  });
};
