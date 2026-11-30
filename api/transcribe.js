// Vercel function: forwards recorded audio to OpenAI Whisper. Same logic as server.js.
const { isKeySet, transcribe } = require('../lib/whisper');

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method', message: 'Use POST.' });
  const key = process.env.OPENAI_API_KEY;
  if (!isKeySet(key)) return res.status(503).json({ error: 'key not set', message: 'OPENAI_API_KEY is not set.' });
  const audio = Buffer.isBuffer(req.body) ? req.body : await readBody(req);
  if (!audio.length) return res.status(400).json({ error: 'empty', message: 'No audio was sent.' });
  try {
    res.status(200).json(await transcribe({ audio, contentType: req.headers['content-type'], apiKey: key }));
  } catch (err) {
    const timeout = err.name === 'AbortError';
    console.error('transcribe failed:', err.status || '', err.message);
    res.status(timeout ? 504 : 502).json({
      error: timeout ? 'timeout' : 'upstream',
      message: timeout ? 'Speech service took too long.' : 'Speech service failed.'
    });
  }
};

module.exports.config = { api: { bodyParser: false } };
