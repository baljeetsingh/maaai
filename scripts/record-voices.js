/*
 * Records every fixed MAAai line once with the natural OpenAI voice, and saves small MP3s
 * in public/voice/. The app plays these clips first, so it sounds natural with no key at all,
 * on the local server and on the static Netlify or Vercel site.
 *
 * Run:      node --env-file=.env scripts/record-voices.js
 * Count:    node scripts/record-voices.js --dry-run
 *
 * One clip per sentence, per language. To fit a small daily limit, one call records up to
 * 20 lines; the audio is cut at the longest silences and each cut is checked against the text
 * length (a bad batch is split in two and recorded again).
 * public/voice/manifest.json keeps a signature of the spoken text, voice, model and style for
 * each clip. A rerun only records what is new or changed, and removes clips for lines that no
 * longer exist. Needs ffmpeg.
 *
 * Options:  --model tts-1-hd   (default gpt-4o-mini-tts; each model has its own daily limit)
 *           --lang hinglish,hi  (only these languages)
 *           --redo              (record again even if a clip from another model exists)
 *           --check             (no calls: remove clips that look badly cut)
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
      add(lang, PHRASES[id][lang] || PHRASES[id].en);    // raw template: sentences with a {slot} are skipped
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
// model: 'gpt-4o-mini-tts' (best, follows the style notes) or 'tts-1-hd' / 'tts-1' (no style notes).
function clipSpec(line, voice, model = tts.TTS_MODEL) {
  const spoken = T.speechText(line.text, line.lang);
  const req = tts.speechRequest(spoken, line.lang, false, voice);
  const style = model === tts.TTS_MODEL ? req.instructions : '';
  return { ...line, spoken, voice: req.voice, model, style, sig: V.hash([spoken, req.voice, model, style].join('|')) };
}

// Group lines into batches: one call records many lines, so a small daily limit goes far.
// Lines in a batch share a language (and so a voice and style).
function batches(specs, maxChars = 700, maxLines = 20) {
  const out = [];
  let cur = null;
  for (const s of specs) {
    const fits = cur && cur.lang === s.lang && cur.voice === s.voice &&
      cur.chars + s.spoken.length <= maxChars && cur.items.length < maxLines;
    if (!fits) { cur = { lang: s.lang, voice: s.voice, model: s.model, style: s.style, chars: 0, items: [] }; out.push(cur); }
    cur.items.push(s);
    cur.chars += s.spoken.length;
  }
  return out;
}

// Where to cut a batch recording into n clips. silences: [{start, end}] in seconds;
// lengths: characters per line. Each cut goes in a pause near where that line should end
// (by its share of the text), preferring longer pauses. A small dynamic program picks
// the best set of pauses in order. Returns n [from, to] pairs, or null if there are too few pauses.
function cutPoints(silences, n, duration, lengths) {
  if (n === 1) return [[0, duration]];
  const lens = lengths || Array(n).fill(1);
  const inside = silences.filter((x) => x.start > 0.05 && x.end < duration - 0.05);
  const m = inside.length;
  if (m < n - 1) return null;
  const total = lens.reduce((a, c) => a + c, 0);
  const expected = [];
  let acc = 0;
  for (let k = 0; k < n - 1; k++) { acc += lens[k]; expected.push((duration * acc) / total); }
  const mid = inside.map((x) => (x.start + x.end) / 2);
  const cost = (k, j) => Math.abs(mid[j] - expected[k]) - 2 * (inside[j].end - inside[j].start);
  // best[k][j]: lowest cost for cuts 0..k with cut k at pause j.
  const best = [];
  const from = [];
  for (let k = 0; k < n - 1; k++) {
    best.push(new Array(m).fill(Infinity));
    from.push(new Array(m).fill(-1));
    let runMin = Infinity;
    let runArg = -1;
    for (let j = k; j < m; j++) {
      if (k === 0) { best[k][j] = cost(k, j); continue; }
      if (best[k - 1][j - 1] < runMin) { runMin = best[k - 1][j - 1]; runArg = j - 1; }
      best[k][j] = runMin + cost(k, j);
      from[k][j] = runArg;
    }
  }
  let j = best[n - 2].indexOf(Math.min(...best[n - 2]));
  const cuts = [];
  for (let k = n - 2; k >= 0; k--) { cuts.unshift(mid[j]); j = from[k][j]; }
  const edges = [0, ...cuts, duration];
  return edges.slice(0, -1).map((f, i) => [f, edges[i + 1]]);
}

// Each clip should be about as long as its text. A clip far too short or long means a bad cut.
// Every line costs a little time on top of its letters (a breath, the pause), so short lines
// like "Okay." are not judged too strictly.
const LINE_OVERHEAD = 0.3;

function cutsLookRight(parts, lengths) {
  const total = parts.reduce((n, [a, b]) => n + (b - a), 0);
  const chars = lengths.reduce((n, c) => n + c, 0);
  const perChar = Math.max(total - LINE_OVERHEAD * parts.length, 0.1) / chars;
  return parts.every(([a, b], i) => {
    const want = LINE_OVERHEAD + perChar * lengths[i];
    const ratio = (b - a) / want;
    return ratio > 0.55 && ratio < 1.7;
  });
}

// After recording: clips much shorter or longer than their text (against the language's usual
// speed) point to a bad cut. Drop them and their neighbours, which share that cut.
// rows: [{ key, seconds, chars }] in recording order. Returns the keys to drop.
function suspectClips(rows) {
  if (!rows.length) return [];
  const rates = rows.map((r) => Math.max(r.seconds - LINE_OVERHEAD, 0.05) / r.chars).sort((a, b) => a - b);
  const median = rates[rates.length >> 1];
  const drop = new Set();
  rows.forEach((r, i) => {
    const ratio = r.seconds / (LINE_OVERHEAD + median * r.chars);
    if (ratio < 0.55 || ratio > 1.7) [i - 1, i, i + 1].forEach((j) => { if (rows[j]) drop.add(rows[j].key); });
  });
  return [...drop];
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

const ffmpeg = (args, input) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...args], { input, maxBuffer: 64 << 20 });

// Finds quiet parts in an mp3. Returns the duration and [{start, end}] in seconds.
function silencesOf(file) {
  const r = require('node:child_process').spawnSync('ffmpeg',
    ['-hide_banner', '-i', file, '-af', 'silencedetect=noise=-32dB:d=0.12', '-f', 'null', '-'], { encoding: 'utf8' });
  const log = r.stderr || '';
  const dur = log.match(/Duration: (\d+):(\d+):([\d.]+)/);
  const duration = dur ? Number(dur[1]) * 3600 + Number(dur[2]) * 60 + Number(dur[3]) : 0;
  const starts = [...log.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  return { duration, silences: starts.map((start, i) => ({ start, end: ends[i] === undefined ? duration : ends[i] })) };
}

// Cut one clip out of the batch file. Mono, 32 kbps: about 4 KB a second, still clear for speech.
function cut(file, from, to) {
  return ffmpeg(['-ss', from.toFixed(3), '-to', to.toFixed(3), '-i', file, '-ac', '1', '-ar', '24000', '-b:a', '32k', '-f', 'mp3', 'pipe:1']);
}

let calls = 0;
async function recordBatch(batch, apiKey) {
  // A blank line between lines gives a clear pause to cut at.
  const body = { model: batch.model, voice: batch.voice, input: batch.items.map((s) => s.spoken).join('\n\n'), response_format: 'mp3' };
  if (batch.style) body.instructions = batch.style + ' Read each line on its own. Leave a long pause, about one and a half seconds, between lines.';
  for (let attempt = 1; attempt <= 3; attempt++) {
    calls += 1;
    const res = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    const detail = (await res.text()).slice(0, 300);
    if (res.status === 429 && /per day/.test(detail)) throw new Error('daily limit reached for ' + batch.model + '. Rerun later; finished clips are kept.');
    if (res.status !== 429 && res.status < 500) throw new Error(`TTS error ${res.status}: ${detail}`);
    await sleep(15000 * attempt);
  }
  throw new Error('gave up after 3 tries');
}

// Records a batch and cuts it. If the cuts look wrong, splits the batch in two and tries again.
async function recordAndCut(batch, apiKey, tmp) {
  const file = path.join(tmp, 'batch.mp3');
  fs.writeFileSync(file, await recordBatch(batch, apiKey));
  await sleep(6500);
  const { duration, silences } = silencesOf(file);
  const lengths = batch.items.map((s) => s.spoken.length);
  const parts = cutPoints(silences, batch.items.length, duration, lengths);
  if (parts && cutsLookRight(parts, lengths)) {
    return batch.items.map((s, i) => ({ spec: s, mp3: cut(file, parts[i][0], parts[i][1]) }));
  }
  if (batch.items.length === 1) return [{ spec: batch.items[0], mp3: cut(file, 0, duration) }];
  // Split at most twice, so a bad recording can not use up the daily limit.
  if ((batch.depth || 0) >= 2) {
    console.log(`  skipped ${batch.items.length} lines: cuts did not line up (they use the live or device voice)`);
    return [];
  }
  console.log(`  cuts did not line up for ${batch.items.length} lines, trying in two halves`);
  const half = Math.ceil(batch.items.length / 2);
  const a = { ...batch, depth: (batch.depth || 0) + 1, items: batch.items.slice(0, half) };
  const b = { ...batch, depth: (batch.depth || 0) + 1, items: batch.items.slice(half) };
  return [...await recordAndCut(a, apiKey, tmp), ...await recordAndCut(b, apiKey, tmp)];
}

async function main() {
  const dry = process.argv.includes('--dry-run');
  const mi = process.argv.indexOf('--model');
  const model = mi > 0 ? process.argv[mi + 1] : tts.TTS_MODEL;
  const li = process.argv.indexOf('--lang');
  const only = li > 0 ? process.argv[li + 1].split(',') : null;
  const voice = process.env.OPENAI_TTS_VOICE;
  const manifestPath = path.join(OUT, 'manifest.json');
  const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : { clips: {} };
  const specs = collectLines(T).map((l) => clipSpec(l, voice, model));
  const todo = plan(specs, manifest, (key) => fs.existsSync(fileOf(key)));
  // Keep clips made earlier with another model: still natural, no need to pay twice.
  const keepOld = todo.record.filter((s) => manifest.clips[s.key] && fs.existsSync(fileOf(s.key)) &&
    manifest.clips[s.key].spoken === s.spoken && !process.argv.includes('--redo'));
  const record = todo.record.filter((s) => !keepOld.includes(s) && (!only || only.includes(s.lang)));
  const groups = batches(record);
  const chars = record.reduce((n, s) => n + s.spoken.length, 0);
  console.log(`${specs.length} clips: ${todo.keep.length + keepOld.length} up to date, ${record.length} to record ` +
    `(${chars} characters, about ${groups.length} calls with ${model}), ${todo.remove.length} to remove`);
  if (dry) return;

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey && !process.argv.includes('--check')) throw new Error('OPENAI_API_KEY is not set. Run with: node --env-file=.env scripts/record-voices.js');

  const clips = {};
  for (const s of [...todo.keep, ...keepOld]) clips[s.key] = manifest.clips[s.key];
  for (const s of todo.record) if (!keepOld.includes(s) && manifest.clips[s.key]) clips[s.key] = manifest.clips[s.key];
  for (const key of todo.remove) fs.rmSync(fileOf(key), { force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const save = () => fs.writeFileSync(manifestPath, JSON.stringify({ about: 'Recorded MAAai lines. Made by scripts/record-voices.js.', clips }, null, 1));
  save();

  if (process.argv.includes('--check')) return checkClips(specs, clips, save);

  const tmp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'maaai-voice-'));
  let done = 0;
  for (const g of groups) {
    for (const { spec: s, mp3 } of await recordAndCut(g, apiKey, tmp)) {
      fs.mkdirSync(path.dirname(fileOf(s.key)), { recursive: true });
      fs.writeFileSync(fileOf(s.key), mp3);
      clips[s.key] = { lang: s.lang, text: s.text, spoken: s.spoken, voice: s.voice, model: s.model, sig: s.sig };
      done += 1;
    }
    save();   // after every batch, so a stop loses nothing
    console.log(`${done}/${record.length} done, ${calls} calls so far (${g.lang})`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
}

// Measures every saved clip and removes the ones that look badly cut (see suspectClips).
function checkClips(specs, clips, save) {
  const seconds = (key) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', fileOf(key)]).toString());
  let dropped = 0;
  for (const lang of LANGS) {
    const rows = specs.filter((s) => s.lang === lang && clips[s.key] && fs.existsSync(fileOf(s.key)))
      .map((s) => ({ key: s.key, seconds: seconds(s.key), chars: clips[s.key].spoken.length, text: clips[s.key].spoken }));
    for (const key of suspectClips(rows)) {
      console.log('  removed', key, clips[key].spoken);
      fs.rmSync(fileOf(key), { force: true });
      delete clips[key];
      dropped += 1;
    }
  }
  save();
  console.log(`check done: removed ${dropped} clips, ${Object.keys(clips).length} left`);
}

if (require.main === module) main().catch((e) => { console.error(e.message, e.detail || ''); process.exit(1); });

module.exports = { collectLines, clipSpec, plan, batches, cutPoints, cutsLookRight, suspectClips, LANGS };
