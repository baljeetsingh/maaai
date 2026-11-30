/*
 * Records every fixed MAAai line once with the natural OpenAI voice, and saves small MP3s
 * in public/voice/. The app plays these clips first, so it sounds natural with no key at all,
 * on the local server and on the static Netlify or Vercel site.
 *
 * Run:      node --env-file=.env scripts/record-voices.js
 * Count:    node scripts/record-voices.js --dry-run
 *
 * One clip per sentence, per language. public/voice/manifest.json keeps a signature of the
 * spoken text, voice and style for each clip. A rerun only records what is new or changed,
 * and removes clips for lines that no longer exist. Needs ffmpeg to make the files small.
 */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const T = require('../public/js/tasks');
const V = require('../public/js/voice');
const tts = require('../lib/tts');

const OUT = path.join(__dirname, '..', 'public', 'voice');
const LANGS = ['en', 'hinglish', 'hi', 'gu'];
const SKIP = /^(btn_|type_placeholder$|privacy$|listening$)/;   // on-screen labels, never spoken
const FARES = [120, 90, 70, 110];                                // RideNow fares, from public/js/phone.js

/* ---------- Pure part: which sentences to record ---------- */

// Every fixed sentence MAAai can say, per language. Sentences with a {slot} that holds
// a name, date or number the user gives are left out: those go to the live voice.
function collectLines(tasks, langs = LANGS) {
  const { PHRASES, TASKS, PLACE_SPOKEN, PLACE_LABEL, phrase } = tasks;
  const seen = new Map();
  const add = (lang, text) => {
    for (const s of V.splitSentences(text)) {
      if (/[{}]/.test(s)) continue;
      const key = V.clipKey(lang, s);
      if (!seen.has(key)) seen.set(key, { key, lang, text: s });
    }
  };
  const places = Object.keys(PLACE_LABEL);
  for (const lang of langs) {
    for (const id of Object.keys(PHRASES)) {
      if (SKIP.test(id)) continue;
      add(lang, phrase(id, lang));                       // fixed sentences of every phrase
    }
    for (const task of Object.values(TASKS)) {
      const total = task.steps.length;
      for (let n = 1; n <= total; n++) add(lang, phrase('step_prefix', lang, { n, total }));
      for (const step of task.steps) {
        const says = typeof step.say === 'function' ? places.map((place) => step.say({ place })) : [step.say];
        for (const say of says) if (say) add(lang, say[lang] || say.en);
        if (step.where) add(lang, step.where[lang] || step.where.en);
      }
    }
    add(lang, phrase('confirm_ride', lang, { to: '' }));
    for (const place of places) {
      add(lang, phrase('confirm_ride', lang, { to: PLACE_SPOKEN[place][lang] || PLACE_SPOKEN[place].en }));
      add(lang, phrase('typed_for_you', lang, { v: PLACE_LABEL[place] }));
    }
    for (const amount of FARES) add(lang, phrase('money_confirm', lang, { amount }));
  }
  return [...seen.values()];
}

// What the voice will be given for a line, and a signature of everything that changes the sound.
function clipSpec(line, voice) {
  const spoken = T.speechText(line.text, line.lang);
  const req = tts.speechRequest(spoken, line.lang, false, voice);
  return { ...line, spoken, voice: req.voice, sig: V.hash([spoken, req.voice, req.model, req.instructions].join('|')) };
}

// Compare wanted clips with the manifest: which to record, which to keep, which files to remove.
function plan(specs, manifest, exists = () => true) {
  const old = (manifest && manifest.clips) || {};
  const record = [];
  const keep = [];
  for (const s of specs) {
    const had = old[s.key];
    if (had && had.sig === s.sig && exists(s.key)) keep.push(s);
    else record.push(s);
  }
  const wanted = new Set(specs.map((s) => s.key));
  const remove = Object.keys(old).filter((k) => !wanted.has(k));
  return { record, keep, remove };
}

/* ---------- Plumbing: OpenAI, ffmpeg and files ---------- */

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fileOf = (key) => path.join(OUT, key + '.mp3');

// Mono, 32 kbps: about 4 KB a second, and still clear for speech.
function shrink(mp3) {
  return execFileSync('ffmpeg', ['-loglevel', 'error', '-i', 'pipe:0', '-ac', '1', '-ar', '24000', '-b:a', '32k', '-f', 'mp3', 'pipe:1'], { input: mp3 });
}

async function recordOne(spec, apiKey) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      return await tts.speak({ text: spec.spoken, lang: spec.lang, voice: spec.voice, apiKey, timeoutMs: 30000 });
    } catch (e) {
      if (e.status !== 429 && e.status < 500) throw e;
      await sleep(15000 * attempt);   // the key allows 10 voice calls a minute
    }
  }
  throw new Error('gave up after 4 tries: ' + spec.key);
}

async function main() {
  const dry = process.argv.includes('--dry-run');
  const voice = process.env.OPENAI_TTS_VOICE;
  const manifestPath = path.join(OUT, 'manifest.json');
  const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : { clips: {} };
  const specs = collectLines(T).map((l) => clipSpec(l, voice));
  const todo = plan(specs, manifest, (key) => fs.existsSync(fileOf(key)));
  const chars = todo.record.reduce((n, s) => n + s.spoken.length, 0);
  console.log(`${specs.length} clips: ${todo.keep.length} up to date, ${todo.record.length} to record (${chars} characters), ${todo.remove.length} to remove`);
  if (dry) return;

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY is not set. Run with: node --env-file=.env scripts/record-voices.js');

  const clips = {};
  for (const s of todo.keep) clips[s.key] = manifest.clips[s.key];
  for (const key of todo.remove) fs.rmSync(fileOf(key), { force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const save = () => fs.writeFileSync(manifestPath, JSON.stringify({ about: 'Recorded MAAai lines. Made by scripts/record-voices.js.', clips }, null, 1));
  save();

  let i = 0;
  for (const s of todo.record) {
    const started = Date.now();
    const mp3 = shrink(await recordOne(s, apiKey));
    fs.mkdirSync(path.dirname(fileOf(s.key)), { recursive: true });
    fs.writeFileSync(fileOf(s.key), mp3);
    clips[s.key] = { lang: s.lang, text: s.text, spoken: s.spoken, voice: s.voice, sig: s.sig };
    save();   // after every clip, so a stop loses nothing
    console.log(`${++i}/${todo.record.length} ${s.key} ${s.text}`);
    await sleep(Math.max(0, 6500 - (Date.now() - started)));
  }
}

if (require.main === module) main().catch((e) => { console.error(e.message, e.detail || ''); process.exit(1); });

module.exports = { collectLines, clipSpec, plan, LANGS };
