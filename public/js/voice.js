/*
 * Voice in and out.
 * In:  OpenAI Whisper (if the server has a key) or the browser's own speech recognition.
 * Out: a natural OpenAI voice (if the server has a key) or the browser's speechSynthesis.
 *      Hindi and Hinglish are spoken from a Devanagari version of the text
 *      (MomTasks.speechText), so the voice says Hindi words the Hindi way.
 * Also measures mic volume for the pulsing ring, the noise floor, and silence.
 */
(function (root) {
  'use strict';

  const SR = root.SpeechRecognition || root.webkitSpeechRecognition;
  const NOISE = 0.035;        // RMS above this before speech starts means a noisy room
  const END_SILENCE_MS = 1500; // stop recording after this much quiet
  const NO_SPEECH_MS = 6000;   // give up if nobody speaks
  const MAX_MS = 20000;

  let mode = 'typing';
  let rate = 0.85;
  let recLang = 'en-IN';
  let stream = null;
  let audioCtx = null;
  let analyser = null;
  let active = null;
  let speaking = false;
  let stopSpeaking = null;
  let voices = [];
  let ttsOn = false;          // natural OpenAI voice, when the server has a key
  let audioEl = null;
  const ttsCache = new Map(); // same line twice? play it from memory, no new cost

  function init(config) {
    const canRecord = !!(navigator.mediaDevices && root.MediaRecorder);
    ttsOn = !!(config && config.tts);
    if (config && config.whisper && canRecord) mode = 'whisper';
    else if (SR) mode = 'browser';
    else mode = 'typing';
    if ('speechSynthesis' in root) {
      const load = () => { voices = speechSynthesis.getVoices(); };
      load();
      speechSynthesis.onvoiceschanged = load;
    }
    return mode;
  }

  async function ensureMic() {
    if (stream && stream.active) {
      if (audioCtx.state === 'suspended') await audioCtx.resume();
      return;
    }
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: true }
    });
    audioCtx = audioCtx || new (root.AudioContext || root.webkitAudioContext)();
    const src = audioCtx.createMediaStreamSource(stream);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 1024;
    src.connect(analyser);
    if (audioCtx.state === 'suspended') await audioCtx.resume();
  }

  function level() {
    if (!analyser) return 0;
    const buf = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(buf);
    let sum = 0;
    for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
    return Math.sqrt(sum / buf.length);
  }

  // Watches the mic: noise floor from the first 300ms, then speech start and end.
  function monitor({ onLevel, onSpeechEnd, onNoSpeech, passive }) {
    const start = performance.now();
    let floorSum = 0, floorN = 0, floor = 0, peak = 0, spoke = false, lastLoud = 0, aboveSince = 0, stopped = false;
    function tick() {
      if (stopped) return;
      const now = performance.now();
      const lv = level();
      if (lv > peak) peak = lv;
      if (onLevel) onLevel(lv);
      if (now - start < 300) {
        floorSum += lv; floorN++; floor = floorSum / floorN;
      } else {
        // Cap the floor: if someone starts talking right away, the first 300ms is speech, not room noise.
        // A low minimum lets quiet laptop mics still count as speech.
        const threshold = Math.max(Math.min(floor, 0.03) * 2.5, 0.012);
        if (lv > threshold) {
          if (!aboveSince) aboveSince = now;
          if (!spoke && now - aboveSince > 120) spoke = true;
          lastLoud = now;
        } else {
          aboveSince = 0;
        }
        if (!passive) {
          if (spoke && now - lastLoud > END_SILENCE_MS) { stopped = true; return onSpeechEnd(); }
          if (!spoke && now - start > NO_SPEECH_MS) { stopped = true; return onNoSpeech(); }
          if (now - start > MAX_MS) { stopped = true; return onSpeechEnd(); }
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    return {
      stop() { stopped = true; if (onLevel) onLevel(0); },
      info() { return { noiseFloor: floor, peak, spoke }; }
    };
  }

  function pickMime() {
    const options = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
    return options.find((m) => root.MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
  }

  async function listenWhisper(opts) {
    try { await ensureMic(); } catch (e) { return { error: 'mic-blocked' }; }
    return new Promise((resolve) => {
      const mime = pickMime();
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      const chunks = [];
      let reason = 'end';
      const stopRec = () => { if (rec.state !== 'inactive') rec.stop(); };
      const mon = monitor({
        onLevel: opts.onLevel,
        onSpeechEnd: () => { reason = 'end'; stopRec(); },
        onNoSpeech: () => { reason = 'silence'; stopRec(); }
      });
      active = {
        finish() { reason = 'manual'; mon.stop(); stopRec(); },
        cancel() { reason = 'cancel'; mon.stop(); stopRec(); }
      };
      rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = async () => {
        mon.stop();
        active = null;
        const info = mon.info();
        if (reason === 'cancel') return resolve({ error: 'cancelled' });
        if (reason === 'silence') return resolve({ error: info.noiseFloor > NOISE ? 'noise' : 'no-speech', noiseFloor: info.noiseFloor, peak: info.peak });
        if (opts.onPartial) opts.onPartial('…');
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 12000);
        try {
          const res = await fetch('api/transcribe', {
            method: 'POST', headers: { 'Content-Type': blob.type }, body: blob, signal: ctrl.signal
          });
          const j = await res.json().catch(() => ({}));
          if (!res.ok) {
            // Whisper is down or the key is bad: switch to the free browser voice for next time.
            if (res.status !== 504 && SR) { mode = 'browser'; return resolve({ error: 'fallback', detail: j.message }); }
            return resolve({ error: j.error === 'key not set' ? 'key' : 'network', detail: j.message });
          }
          if (!j.text || (j.noSpeechProb > 0.5 && !info.spoke)) {
            return resolve({ error: info.noiseFloor > NOISE ? 'noise' : 'no-speech', noiseFloor: info.noiseFloor });
          }
          resolve({
            text: j.text, confidence: j.confidence, noSpeech: j.noSpeechProb, lang: j.language,
            noiseFloor: info.noiseFloor, source: 'whisper'
          });
        } catch (e) {
          resolve({ error: navigator.onLine === false ? 'offline' : 'network' });
        } finally {
          clearTimeout(timer);
        }
      };
      rec.start(250);
    });
  }

  async function listenBrowser(opts) {
    let mon = null;
    try {
      await ensureMic();
      mon = monitor({ onLevel: opts.onLevel, passive: true });
    } catch (e) { /* the ring is optional; recognition reports mic errors itself */ }
    return new Promise((resolve) => {
      const rec = new SR();
      rec.lang = recLang;
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      let finalText = '', conf = null, err = null, cancelled = false, done = false;
      rec.onresult = (e) => {
        let interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) { finalText += r[0].transcript; conf = r[0].confidence; } else interim += r[0].transcript;
        }
        if (opts.onPartial) opts.onPartial((finalText + ' ' + interim).trim());
      };
      rec.onerror = (e) => { err = e.error; };
      rec.onend = () => {
        if (done) return;
        done = true;
        active = null;
        const nf = mon ? mon.info().noiseFloor : 0;
        if (mon) mon.stop();
        if (cancelled) return resolve({ error: 'cancelled' });
        if (err === 'not-allowed' || err === 'service-not-allowed' || err === 'audio-capture') return resolve({ error: 'mic-blocked' });
        if (err === 'network') return resolve({ error: navigator.onLine === false ? 'offline' : 'network' });
        const text = finalText.trim();
        if (!text) return resolve({ error: nf > NOISE ? 'noise' : 'no-speech', noiseFloor: nf });
        resolve({ text, confidence: conf ? conf : null, noiseFloor: nf, source: 'browser' });
      };
      active = { finish() { rec.stop(); }, cancel() { cancelled = true; rec.abort(); } };
      try { rec.start(); } catch (e) { done = true; active = null; if (mon) mon.stop(); resolve({ error: 'unsupported' }); }
    });
  }

  function listen(opts = {}) {
    cancelSpeech();
    if (mode === 'whisper') return listenWhisper(opts);
    if (mode === 'browser') return listenBrowser(opts);
    return Promise.resolve({ error: 'unsupported' });
  }

  // Better voices first. Basic voices (like Lekha and Rishi on a Mac) sound robotic.
  // Premium and Enhanced (Apple), Natural and Online (Microsoft Edge) and Google (Chrome)
  // voices sound far more like a real person.
  function voiceScore(v) {
    const n = v.name;
    if (/premium/i.test(n)) return 5;
    if (/enhanced|natural|neural|online|siri/i.test(n)) return 4;
    if (/google/i.test(n)) return 3;
    return v.localService === false ? 2 : 1;
  }
  function pickVoice(code) {
    const norm = (l) => String(l || '').replace('_', '-').toLowerCase();
    const c = code.toLowerCase();
    const base = c.split('-')[0];
    const best = (list) => list.slice().sort((a, b) => voiceScore(b) - voiceScore(a))[0];
    const exact = voices.filter((v) => norm(v.lang) === c);
    const near = voices.filter((v) => norm(v.lang).startsWith(base) && (c !== 'en-in' || norm(v.lang).endsWith('-in')));
    const any = voices.filter((v) => norm(v.lang).startsWith(base));
    return best(exact) || best(near) || best(any) || null;
  }

  // What the voice says: Devanagari for Hindi and Hinglish, numbers as words.
  function spokenText(text, lang) {
    const T = root.MomTasks;
    return T && T.speechText ? T.speechText(text, lang) || text : text;
  }

  // Natural voice from the server. Resolves true if it played, false to fall back.
  async function speakNatural(text, lang, opts) {
    const slow = (opts.rate || rate) < 0.8;
    const key = lang + '|' + (slow ? 's' : 'n') + '|' + text;
    let url = ttsCache.get(key);
    if (!url) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 9000);
      try {
        const res = await fetch('api/speak', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, lang, slow }), signal: ctrl.signal
        });
        if (!res.ok) { if (res.status === 503) ttsOn = false; return false; }
        url = URL.createObjectURL(await res.blob());
        ttsCache.set(key, url);
      } catch (e) {
        return false;
      } finally {
        clearTimeout(timer);
      }
    }
    return new Promise((resolve) => {
      audioEl = audioEl || new Audio();
      audioEl.src = url;
      let finished = false;
      const fin = (ok) => {
        if (finished) return;
        finished = true;
        speaking = false;
        stopSpeaking = null;
        resolve(ok);
      };
      audioEl.onended = () => fin(true);
      audioEl.onerror = () => fin(false);
      speaking = true;
      stopSpeaking = () => { audioEl.pause(); fin(true); };
      audioEl.play().catch(() => fin(false));
    });
  }

  // lang is 'en', 'hinglish' or 'hi'. The screen keeps the caption; the voice gets spoken text.
  async function speak(text, lang, opts = {}) {
    if (!text) return;
    const words = spokenText(text, lang);
    if (ttsOn) {
      cancelSpeech();
      if (await speakNatural(words, lang, opts)) return;
    }
    return speakBrowser(words, lang, opts);
  }

  function speakBrowser(text, lang, opts = {}) {
    return new Promise((resolve) => {
      if (!('speechSynthesis' in root) || !text) return resolve();
      speechSynthesis.cancel();
      // Hinglish is spoken in Devanagari, so it needs the Hindi voice too.
      const code = lang === 'hi' || lang === 'hinglish' ? 'hi-IN' : 'en-IN';
      const u = new SpeechSynthesisUtterance(text);
      const v = pickVoice(code);
      if (v) u.voice = v;
      u.lang = code;
      u.rate = opts.rate || rate;
      let finished = false;
      const fin = () => {
        if (finished) return;
        finished = true;
        speaking = false;
        stopSpeaking = null;
        clearTimeout(guard);
        resolve();
      };
      // Some browsers never fire onend, so a timer makes sure the flow keeps going.
      const guard = setTimeout(fin, 2500 + (text.length * 95) / u.rate);
      u.onend = fin;
      u.onerror = fin;
      speaking = true;
      stopSpeaking = fin;
      speechSynthesis.speak(u);
    });
  }

  function cancelSpeech() {
    if ('speechSynthesis' in root) speechSynthesis.cancel();
    if (audioEl) audioEl.pause();
    if (stopSpeaking) stopSpeaking();
  }

  function chime() {
    try {
      audioCtx = audioCtx || new (root.AudioContext || root.webkitAudioContext)();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(880, audioCtx.currentTime);
      o.frequency.setValueAtTime(1320, audioCtx.currentTime + 0.08);
      g.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.15, audioCtx.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.22);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + 0.25);
    } catch (e) { /* no sound is fine */ }
  }

  root.Voice = {
    init, listen, speak, cancelSpeech, chime, NOISE,
    finish: () => active && active.finish(),
    cancel: () => active && active.cancel(),
    isListening: () => !!active,
    isSpeaking: () => speaking,
    mode: () => mode,
    natural: () => ttsOn,
    voiceName: (code) => { const v = pickVoice(code); return v ? v.name : 'default'; },
    setRate: (r) => { rate = r; },
    rate: () => rate,
    setRecLang: (l) => { recLang = l; },
    recLang: () => recLang
  };
})(self);
