/*
 * Listens back to the voice samples with Whisper, as a rough check that a Hindi ear
 * hears Hindi. Prints the language Whisper detects and what it heard.
 * Run:  node --env-file=.env scripts/voice-check.js [file ...]
 * Each file is one small paid call (whisper-1).
 */
const fs = require('node:fs');
const path = require('node:path');

const DIR = path.join(__dirname, '..', 'docs', 'voice-samples');
const FILES = process.argv.slice(2).length ? process.argv.slice(2) : [
  'before-2-step-coral', '2-step-coral', '2-step-sage', '2-step-shimmer', '2-step-nova',
  'before-3-date-coral', '3-date-coral', '3-date-sage', '3-date-shimmer', '3-date-nova'
];

async function main() {
  for (const f of FILES) {
    const form = new FormData();
    form.append('file', new Blob([fs.readFileSync(path.join(DIR, f.replace(/\.mp3$/, '') + '.mp3'))], { type: 'audio/mpeg' }), 'a.mp3');
    form.append('model', 'whisper-1');
    form.append('response_format', 'verbose_json');
    const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, body: form
    });
    const j = await res.json();
    console.log(f.padEnd(22), '|', j.language, '|', j.duration ? j.duration.toFixed(1) + 's' : '', '|', j.text || `error ${res.status}`);
    await new Promise((r) => setTimeout(r, 4000));
  }
}

main().catch((e) => { console.error(e.message); process.exit(1); });
