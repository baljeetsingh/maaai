#!/usr/bin/env node
/*
 * Listen to every pre-recorded clip with Whisper and check it says its line.
 * Batch recording cuts long audio into pieces, and a bad cut can put the wrong words
 * in a clip. This finds those clips.
 *
 *   node scripts/verify-clips.js            report only (docs/voice-clip-check.json)
 *   node scripts/verify-clips.js --prune    also take bad clips out of the manifest
 *                                           (the mp3 files stay; the app then uses the
 *                                            live or browser voice for those lines)
 *   --lang hinglish   only one language     --gap 21   seconds between calls
 *   --strict hinglish keep only the clips in that language that passed a check (no API calls)
 *
 * Needs OPENAI_API_KEY (from .env). Never prints the key.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const MANIFEST = path.join(ROOT, 'public/voice/manifest.json');
const REPORT = path.join(ROOT, 'docs/voice-clip-check.json');

// Pure part: how close two lines are, 0..1, ignoring case, spaces and punctuation.
function clean(s) {
  return String(s || '').toLowerCase().normalize('NFC')
    .replace(/[़ँ]/g, '')          // nukta and chandrabindu vary in Whisper output
    .replace(/[^\p{L}\p{N}]+/gu, '');
}
function similarity(a, b) {
  const x = clean(a);
  const y = clean(b);
  if (!x && !y) return 1;
  if (!x || !y) return 0;
  const d = [];
  for (let i = 0; i <= x.length; i++) d.push([i]);
  for (let j = 1; j <= y.length; j++) d[0][j] = j;
  for (let i = 1; i <= x.length; i++) {
    for (let j = 1; j <= y.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    }
  }
  return 1 - d[x.length][y.length] / Math.max(x.length, y.length);
}

async function transcribe(file, lang, apiKey) {
  const fd = new FormData();
  fd.append('file', new Blob([fs.readFileSync(file)], { type: 'audio/mpeg' }), 'clip.mp3');
  fd.append('model', 'whisper-1');
  fd.append('language', lang === 'en' ? 'en' : lang === 'gu' ? 'gu' : 'hi');
  for (let tries = 0; tries < 6; tries++) {
    const r = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST', headers: { Authorization: `Bearer ${apiKey}` }, body: fd
    });
    if (r.status === 429) { await new Promise((ok) => setTimeout(ok, 30000)); continue; }
    const j = await r.json();
    if (!r.ok) throw new Error((j.error && j.error.message) || `HTTP ${r.status}`);
    return j.text || '';
  }
  throw new Error('rate limited too many times');
}

async function main() {
  const args = process.argv.slice(2);
  const prune = args.includes('--prune');
  const only = args.includes('--lang') ? args[args.indexOf('--lang') + 1] : null;
  const gap = Number(args.includes('--gap') ? args[args.indexOf('--gap') + 1] : 21) * 1000;
  const MIN = 0.6;
  const strict = args.includes('--strict') ? args[args.indexOf('--strict') + 1] : null;
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  const clips = manifest.clips || manifest;
  const report = fs.existsSync(REPORT) ? JSON.parse(fs.readFileSync(REPORT, 'utf8')) : {};

  // --strict hinglish: in that language keep only clips Whisper confirmed. No API calls.
  if (strict) {
    const drop = Object.keys(clips).filter((k) => clips[k].lang === strict && !(report[k] && report[k].ok && report[k].sig === clips[k].sig));
    drop.forEach((k) => { delete clips[k]; });
    fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1) + '\n');
    console.log(`Strict ${strict}: kept ${Object.keys(clips).filter((k) => clips[k].lang === strict).length}, took out ${drop.length}. The mp3 files are kept.`);
    return;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) { console.error('OPENAI_API_KEY is not set.'); process.exit(1); }
  // Hinglish first: its clips came from batch cuts most often.
  const keys = Object.keys(clips)
    .filter((k) => !only || clips[k].lang === only)
    .sort((a, b) => (clips[a].lang === 'hinglish' ? 0 : 1) - (clips[b].lang === 'hinglish' ? 0 : 1));

  for (const k of keys) {
    const c = clips[k];
    if (report[k] && report[k].sig === c.sig && report[k].heard !== undefined) continue;   // checked already
    try {
      const heard = await transcribe(path.join(ROOT, 'public/voice', k + '.mp3'), c.lang, apiKey);
      const score = Math.round(similarity(c.spoken || c.text, heard) * 100) / 100;
      report[k] = { sig: c.sig, lang: c.lang, expected: c.spoken || c.text, heard, score, ok: score >= MIN };
      console.log(`${score >= MIN ? 'ok ' : 'BAD'} ${score.toFixed(2)} ${k} | ${c.spoken || c.text} | ${heard}`);
    } catch (e) {
      console.log(`ERR ${k} ${e.message.slice(0, 80)}`);
    }
    fs.writeFileSync(REPORT, JSON.stringify(report, null, 1));
    await new Promise((ok) => setTimeout(ok, gap));
  }

  const bad = Object.keys(report).filter((k) => report[k].ok === false && clips[k]);
  console.log(`\nChecked ${Object.keys(report).length}. Bad: ${bad.length}.`);
  if (prune && bad.length) {
    bad.forEach((k) => { delete clips[k]; });
    fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1) + '\n');
    console.log(`Took ${bad.length} bad clips out of the manifest. The mp3 files are kept.`);
  }
}

if (require.main === module) main();
module.exports = { similarity, clean };
