/*
 * Makes sample MP3s of real MAAai lines in a few OpenAI voices, so a person can listen and pick.
 * Run:  node --env-file=.env scripts/voice-samples.js [voice ...]
 * Needs OPENAI_API_KEY. Each file is one small paid call (gpt-4o-mini-tts).
 * Output: docs/voice-samples/
 */
const fs = require('node:fs');
const path = require('node:path');
const tts = require('../lib/tts');
const T = require('../public/js/tasks');

const OUT = path.join(__dirname, '..', 'docs', 'voice-samples');
const VOICES = process.argv.slice(2).length ? process.argv.slice(2) : ['coral', 'sage', 'shimmer', 'nova'];

// Real lines from the app, exactly as the screen shows them.
const LINES = [
  { id: '1-greet', lang: 'hinglish', text: T.phrase('greet', 'hinglish') },
  { id: '2-step', lang: 'hinglish', text: T.phrase('step_prefix', 'hinglish', { n: 2, total: 8 }) + ' ' + T.TASKS.pension.steps[1].say.hinglish },
  { id: '3-date', lang: 'hinglish', text: T.phrase('readback_dob', 'hinglish', { v: '10 March 1960' }) },
  { id: '4-phone', lang: 'hinglish', text: T.phrase('readback_phone', 'hinglish', { v: '9 8 7 6 5 4 3 2 1 0' }) },
  { id: '5-scam-hindi', lang: 'hi', text: T.phrase('scam', 'hi') }
];

// The key allows only 10 voice calls a minute (and 50 a day), so wait between calls.
const pause = () => new Promise((r) => setTimeout(r, 6500));

// Skips files that already exist, so a rerun only makes what is missing.
async function save(file, args) {
  const target = path.join(OUT, file);
  if (fs.existsSync(target)) return;
  fs.writeFileSync(target, await tts.speak(args));
  console.log('saved', file);
  await pause();
}

async function main() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY is not set');
  fs.mkdirSync(OUT, { recursive: true });
  const rows = [];

  // "Before": the old way, Latin Hinglish with English instructions. Two lines only.
  for (const line of LINES.slice(1, 3)) {
    const file = `before-${line.id}-coral.mp3`;
    await save(file, { text: line.text, lang: 'en', voice: 'coral', apiKey });
    rows.push({ file, spoken: line.text });
  }

  for (const voice of VOICES) {
    for (const line of LINES) {
      const spoken = T.speechText(line.text, line.lang);
      const file = `${line.id}-${voice}.mp3`;
      await save(file, { text: spoken, lang: line.lang, voice, apiKey });
      rows.push({ file, spoken });
    }
  }
  fs.writeFileSync(path.join(OUT, 'lines.json'), JSON.stringify({ lines: LINES, files: rows }, null, 2));
}

main().catch((e) => { console.error(e.message, e.detail || ''); process.exit(1); });
