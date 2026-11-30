const path = require('path');
const express = require('express');
const { isKeySet, transcribe } = require('./lib/whisper');
const tts = require('./lib/tts');

const PORT = Number(process.env.PORT) || 3000;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
const WHISPER_ON = isKeySet(OPENAI_API_KEY);

const app = express();
app.disable('x-powered-by');
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

app.get('/api/health', (req, res) => res.json({ ok: true }));

// The page asks which voice mode to use. It never sees the key itself.
app.get('/api/config', (req, res) => {
  res.json({
    whisper: WHISPER_ON,
    tts: WHISPER_ON,
    message: WHISPER_ON ? 'Whisper is on.' : 'Whisper key not set. Using the browser voice instead.'
  });
});

app.post('/api/transcribe', express.raw({ type: () => true, limit: '10mb' }), async (req, res) => {
  if (!WHISPER_ON) {
    return res.status(503).json({ error: 'key not set', message: 'OPENAI_API_KEY is not set.' });
  }
  if (!req.body || !req.body.length) {
    return res.status(400).json({ error: 'empty', message: 'No audio was sent.' });
  }
  try {
    const result = await transcribe({
      audio: req.body,
      contentType: req.headers['content-type'],
      apiKey: OPENAI_API_KEY
    });
    res.json(result);
  } catch (err) {
    const timeout = err.name === 'AbortError';
    console.error('transcribe failed:', err.status || '', err.message, err.detail || '');
    res.status(timeout ? 504 : 502).json({
      error: timeout ? 'timeout' : 'upstream',
      message: timeout ? 'Speech service took too long.' : 'Speech service failed.'
    });
  }
});

// Natural voice: turns MAAai's reply into speech with OpenAI. Same key as Whisper.
app.post('/api/speak', express.json({ limit: '20kb' }), async (req, res) => {
  if (!WHISPER_ON) return res.status(503).json({ error: 'key not set', message: 'OPENAI_API_KEY is not set.' });
  const { text, lang, slow } = req.body || {};
  try {
    const audio = await tts.speak({ text, lang, slow, voice: process.env.OPENAI_TTS_VOICE, apiKey: OPENAI_API_KEY });
    res.set('Content-Type', 'audio/mpeg').set('Cache-Control', 'no-store').send(audio);
  } catch (err) {
    console.error('speak failed:', err.status || '', err.message, err.detail || '');
    res.status(err.status === 400 ? 400 : 502).json({ error: 'upstream', message: 'Voice service failed.' });
  }
});

app.listen(PORT, () => {
  console.log(`MAAai is running on http://localhost:${PORT}`);
  console.log(WHISPER_ON ? 'Voice: OpenAI Whisper' : 'Voice: browser speech (Whisper key not set)');
});
