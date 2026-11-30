/*
 * MAAai guide engine: the voice flow, step by step guidance and every "something went wrong" path.
 * States: idle -> asking -> (confirm) -> guiding -> done. Answers are expected as:
 *   task | yesno | field | command
 */
(function () {
  'use strict';

  const P = window.MomParse;
  const T = window.MomTasks;
  const A = window.MomA11y;
  const $ = (id) => document.getElementById(id);
  // On/off switches from the Settings card (settings.js). Missing = everything on.
  const pref = (k) => !window.MAAprefs || window.MAAprefs.get(k) !== false;

  const S = {
    state: 'idle',
    expect: 'task',
    lang: 'en',
    task: null,
    i: 0,
    fails: 0,
    fieldFails: 0,
    silences: 0,
    place: null,
    filled: {},
    yn: null,
    fieldStep: null,
    tapped: null,
    ringId: null,
    timers: [],
    token: 0,
    greeted: false,
    goal: '',
    history: []
  };

  const tr = (id, vars) => T.phrase(id, S.lang, vars);
  const task = () => (S.task ? T.TASKS[S.task] : null);
  const currentStep = () => (task() ? task().steps[S.i] : null);
  const ctx = () => ({ place: S.place || Phone.place(), contact: S.contact || Phone.contact() });
  // The name of the person a message goes to, in the reply language.
  const contactName = () => {
    const n = T.CONTACT_NAME[S.contact || Phone.contact() || 'rahul'];
    return n[S.lang] || n.en;
  };
  const targetOf = (step) => (typeof step.target === 'function' ? step.target(ctx()) : step.target);
  const backId = () => (Phone.find('app-back') ? 'app-back' : 'nav-back');

  function stepText(step) {
    if (!step) return '';
    const s = typeof step.say === 'function' ? step.say(ctx()) : step.say;
    return s ? (s[S.lang] || s.en) : '';
  }
  function whereText(step) {
    return step && step.where ? (step.where[S.lang] || step.where.en) : '';
  }

  /* ---------- screen helpers ---------- */

  function setMom(text) {
    $('cap-text').textContent = text;
    $('caption').hidden = false;
  }
  function setHeard(text) {
    $('cap-heard').textContent = text ? '🗣️ ' + text : '';
  }
  function setStep(n, total) {
    $('cap-step').textContent = n ? `Step ${n} of ${total}` : '';
    $('cap-progress').hidden = !n;
    if (n) $('cap-progress').firstElementChild.style.width = Math.round((n / total) * 100) + '%';
  }
  const BUBBLE_LABEL = {
    idle: 'Talk to MAAai', waiting: 'Tap to talk to MAAai', listening: 'MAAai is listening. Tap when you finish.',
    speaking: 'MAAai is speaking. Tap to talk.', done: 'Task done. Tap to talk again.', error: 'Something went wrong. Tap to try again.'
  };
  function setBubble(state) {
    $('bubble').dataset.state = state;
    $('bubble').setAttribute('aria-label', BUBBLE_LABEL[state] || BUBBLE_LABEL.idle);
    $('caption').classList.toggle('listening', state === 'listening');
    updateQuick();
  }

  // Quick replies: only the few answers that make sense right now (like smart replies).
  // Each chip shows and says words in the language picked at the top: [label, what it says].
  const CHIP = {
    yes: { en: ['✅ Yes', 'yes'], hinglish: ['✅ Haan', 'haan'], hi: ['✅ हाँ', 'हाँ'], gu: ['✅ હા', 'હા'] },
    no: { en: ['❌ No', 'no'], hinglish: ['❌ Nahin', 'nahin'], hi: ['❌ नहीं', 'नहीं'], gu: ['❌ ના', 'ના'] },
    again: { en: ['🔁 Say again', 'repeat'], hinglish: ['🔁 Phir se', 'phir se boliye'], hi: ['🔁 फिर से', 'फिर से बोलिए'], gu: ['🔁 ફરીથી', 'ફરીથી બોલો'] },
    where: { en: ['👀 Where?', 'where is it'], hinglish: ['👀 Kahan hai?', 'kahan hai'], hi: ['👀 कहाँ है?', 'कहाँ है'], gu: ['👀 ક્યાં છે?', 'ક્યાં છે'] },
    slow: { en: ['🐢 Slower', 'slowly please'], hinglish: ['🐢 Dheere', 'dheere boliye'], hi: ['🐢 धीरे', 'धीरे बोलिए'], gu: ['🐢 ધીમે', 'ધીમે બોલો'] },
    stop: { en: ['✋ Stop', 'stop'], hinglish: ['✋ Ruko', 'ruko'], hi: ['✋ रुको', 'रुको'], gu: ['✋ રોકો', 'રોકો'] },
    pension: { en: ['🏛️ Pension form', 'I want to fill the pension form'], hinglish: ['🏛️ Pension form', 'Mujhe pension ka form bharna hai'], hi: ['🏛️ पेंशन फॉर्म', 'मुझे पेंशन का फॉर्म भरना है'], gu: ['🏛️ પેન્શન ફોર્મ', 'મારે પેન્શન ફોર્મ ભરવું છે'] },
    ride: { en: ['🛺 Ride to station', 'Book a ride to the station'], hinglish: ['🛺 Station jaana hai', 'Station ke liye gaadi book karni hai'], hi: ['🛺 स्टेशन जाना है', 'मुझे स्टेशन जाना है'], gu: ['🛺 સ્ટેશન જવું છે', 'મારે સ્ટેશન જવું છે'] },
    chat: { en: ['💬 Message my son', 'Send a message to my son'], hinglish: ['💬 Beta ko message', 'Beta ko message bhejna hai'], hi: ['💬 बेटे को मैसेज', 'बेटे को मैसेज भेजना है'], gu: ['💬 દીકરાને મેસેજ', 'દીકરાને મેસેજ મોકલવો છે'] },
    font: { en: ['🔠 Bigger letters', 'Make the letters bigger'], hinglish: ['🔠 Bade akshar', 'Akshar bade karo'], hi: ['🔠 बड़े अक्षर', 'अक्षर बड़े करो'], gu: ['🔠 મોટા અક્ષર', 'અક્ષર મોટા કરો'] }
  };
  const PLACE_CHIP = {
    station: { en: 'Railway station', hi: 'स्टेशन', gu: 'સ્ટેશન' },
    mandir: { en: 'Temple', hinglish: 'Mandir', hi: 'मंदिर', gu: 'મંદિર' },
    market: { en: 'Market', hinglish: 'Bazaar', hi: 'बाज़ार', gu: 'બજાર' }
  };
  const FIELD_REPLIES = {
    name: () => [['Kamla Patel', 'Mera naam Kamla Patel hai']],
    dob: () => [['10 March 1960', 'das March unnees sau saath'], ['10/03/1960', '10/03/1960']],
    phone: () => [['98765 43210', '98765 43210']],
    msg: (lang) => [({
      en: "I am fine, don't worry",
      hinglish: 'Main theek hoon, chinta mat karo',
      hi: 'मैं ठीक हूँ, चिंता मत करो',
      gu: 'હું મજામાં છું, ચિંતા ના કરશો'
    })[lang] || "I am fine, don't worry"].map((t) => [t, t]),
    place: (lang) => Object.keys(PLACE_CHIP).map((k) => {
      const t = PLACE_CHIP[k][lang] || PLACE_CHIP[k].en;
      return [t, t];
    })
  };
  const chip = (id) => CHIP[id][S.lang] || CHIP[id].en;
  let quickKey = '';
  function updateQuick() {
    const box = $('quick');
    if (!box) return;
    let items, hint;
    if (S.yn) {
      items = [chip('yes'), chip('no'), chip('again')];
      hint = 'MAAai is asking yes or no';
    } else if (S.fieldStep && FIELD_REPLIES[S.fieldStep.field]) {
      items = FIELD_REPLIES[S.fieldStep.field](S.lang).concat([chip('again')]);
      hint = 'Say your answer';
    } else if (S.state === 'guiding') {
      items = [chip('where'), chip('again'), chip('slow'), chip('stop')];
      hint = 'While you tap';
    } else {
      items = [chip('pension'), chip('ride'), chip('chat'), chip('font')];
      hint = 'Tap to say it';
    }
    const key = items.map((x) => x.join('=')).join('|');
    if (key === quickKey) return;
    quickKey = key;
    $('quick-hint').textContent = hint;
    box.innerHTML = '';
    items.forEach(([label, say]) => {
      const b = document.createElement('button');
      b.dataset.say = say;
      b.textContent = label;
      box.appendChild(b);
    });
  }

  // Session score: shows how much MAAai did with no human help.
  const stats = { tasks: 0, spoken: 0, calls: 0 };
  function bump(key, n) {
    stats[key] += n || 1;
    const el = $('stat-' + key);
    if (el) el.textContent = stats[key];
  }
  function confetti() {
    if (!pref('confetti')) return;
    const box = document.createElement('div');
    box.className = 'confetti';
    const colors = ['#ff8a3d', '#7b4dff', '#1fbf8f', '#ffc49b', '#9a74ff', '#ffffff'];
    for (let i = 0; i < 70; i++) {
      const c = document.createElement('i');
      c.style.left = Math.random() * 100 + '%';
      c.style.background = colors[i % colors.length];
      c.style.animationDuration = 1.6 + Math.random() * 1.6 + 's';
      c.style.animationDelay = Math.random() * .5 + 's';
      box.appendChild(c);
    }
    $('phone').appendChild(box);
    setTimeout(() => box.remove(), 4000);
  }
  function showYN(on) {
    $('cap-yn').hidden = !on;
  }
  function showCards() {
    const box = $('cap-cards');
    box.innerHTML = '';
    Object.keys(T.TASKS).forEach((key) => {
      const t = T.TASKS[key];
      const b = document.createElement('button');
      b.className = 'task-card';
      b.innerHTML = `<span>${t.icon}</span>${t.label[S.lang] || t.label.en}`;
      b.onclick = () => { log('user', '(tapped card) ' + t.label.en); hideCards(); S.task = key; S.goal = t.label.en; S.history = []; beginTask(); };
      box.appendChild(b);
    });
    box.hidden = false;
  }
  function hideCards() { $('cap-cards').hidden = true; }
  function showType() {
    $('type-form').hidden = false;
    $('type-input').placeholder = tr('type_placeholder');
  }
  function showPrivacy(on) {
    $('privacy').hidden = !on;
    $('privacy').textContent = '🔒 ' + tr('privacy');
  }
  function labels() {
    $('type-input').placeholder = tr('type_placeholder');
    $('btn-yes').textContent = tr('btn_yes');
    $('btn-no').textContent = tr('btn_no');
    // Icon on top, word below. The icon is hidden from screen readers.
    [['act-repeat', '🔁', 'btn_repeat'], ['act-where', '👀', 'btn_where'], ['act-stop', '✋', 'btn_stop'], ['act-type', '⌨️', 'btn_type']]
      .forEach(([id, icon, key]) => {
        const b = $(id);
        b.innerHTML = '<span class="ic" aria-hidden="true"></span><span></span>';
        b.firstChild.textContent = icon;
        b.lastChild.textContent = tr(key);
      });
  }

  // Place the ring exactly on the target. The ring lives inside the phone frame, so we
  // measure from the frame's inner edge (clientLeft/Top skips its border), and keep the
  // ring glued to the target every frame (scrolling, font size, screen changes).
  let ringTrack = null;
  function placeRing() {
    const ring = $('ring');
    const el = S.ringId && Phone.find(S.ringId);
    if (!el || !el.isConnected) { ring.hidden = true; ringTrack = null; return; }
    const phoneEl = $('phone');
    const phone = phoneEl.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const pad = ring.classList.contains('big') ? 12 : 6;
    const x = r.left - phone.left - phoneEl.clientLeft - pad;
    const y = r.top - phone.top - phoneEl.clientTop - pad;
    ring.style.transform = `translate(${x}px, ${y}px)`;
    ring.style.width = r.width + pad * 2 + 'px';
    ring.style.height = r.height + pad * 2 + 'px';
    ringTrack = requestAnimationFrame(placeRing);
  }
  // Keep the target above the caption card, not hidden behind it. Runs again when the caption grows.
  function fitTarget(el) {
    const screen = $('screen');
    const cap = $('caption');
    const pill = $('privacy').hidden ? 0 : 48;   // the privacy pill sits just above the sheet
    screen.style.scrollPaddingBottom = (cap.hidden ? 20 : cap.offsetHeight + 20 + pill) + 'px';
    screen.style.paddingBottom = (cap.hidden ? 0 : cap.offsetHeight) + 'px';
    el.scrollIntoView({ block: 'nearest' });
  }
  function highlight(id, big) {
    const ring = $('ring');
    const el = id && Phone.find(id);
    if (!el) { ring.hidden = true; S.ringId = null; return false; }
    fitTarget(el);
    S.ringId = id;
    ring.classList.toggle('big', !!big);
    ring.hidden = false;
    if (ringTrack) cancelAnimationFrame(ringTrack);
    placeRing();
    refreshTree();
    return true;
  }
  function clearHighlight() {
    $('ring').hidden = true; S.ringId = null;
    if (ringTrack) cancelAnimationFrame(ringTrack);
    ringTrack = null;
    refreshTree();
  }

  /* ---------- what MAAai sees: the accessibility tree ---------- */

  const ROLE_ICON = { button: '🔘', textbox: '✏️', password: '🔒', slider: '🎚️', text: '🔤' };
  let treeTimer = null;

  function seeScreen() {
    return A.prune(A.snapshot($('phone')));
  }

  function refreshTree() {
    clearTimeout(treeTimer);
    treeTimer = setTimeout(renderTree, 80);
  }

  function renderTree() {
    const nodes = seeScreen();
    $('tree-count').textContent = `${nodes.length} nodes on screen "${Phone.current()}"`;
    const ul = $('tree');
    ul.innerHTML = '';
    nodes.forEach((n) => {
      const li = document.createElement('li');
      if (n.id === S.ringId) li.className = 'tree-target';
      if (n.sensitive) li.classList.add('tree-secret');
      const val = n.value !== undefined && n.value !== '' ? ` = "${n.value}"` : '';
      li.textContent = `${ROLE_ICON[n.role] || '•'} ${n.role} "${n.label}"${val}`;
      const small = document.createElement('small');
      small.textContent = ` [${n.bounds.join(', ')}]` + (n.id === S.ringId ? '  ⭕ target' : '') + (n.sensitive ? '  not sent' : '');
      li.appendChild(small);
      ul.appendChild(li);
    });
    $('tree-json').textContent = JSON.stringify(
      A.toModelInput({ goal: S.goal, language: S.lang, history: S.history, nodes }), null, 1);
  }

  function log(who, text, meta) {
    const li = document.createElement('li');
    li.className = 'log-' + who;
    const bits = [];
    if (meta && meta.source) bits.push(meta.source);
    if (meta && typeof meta.confidence === 'number') bits.push('conf ' + Math.round(meta.confidence * 100) + '%');
    if (meta && meta.lang) bits.push(meta.lang);
    li.innerHTML = `<b>${who === 'mom' ? 'MAAai' : who === 'user' ? 'You' : 'System'}</b> <span></span>` +
      (bits.length ? ` <small>${bits.join(' · ')}</small>` : '');
    li.querySelector('span').textContent = text;
    const list = $('log');
    list.appendChild(li);   // chat order: newest at the bottom
    while (list.children.length > 60) list.firstChild.remove();
    list.scrollTop = list.scrollHeight;
  }

  /* ---------- speaking and listening ---------- */

  async function say(text, opts) {
    if (!text) return;
    setMom(text);
    log('mom', text);
    if (!pref('speak')) return;   // captions and the log still show the words
    setBubble('speaking');
    await Voice.speak(text, S.lang, opts);
    if ($('bubble').dataset.state === 'speaking') setBubble(S.state === 'idle' ? 'idle' : 'waiting');
  }
  const sayId = (id, vars, opts) => say(tr(id, vars), opts);

  function clearTimers() { S.timers.forEach(clearTimeout); S.timers = []; }

  // No tap for 12s: say the step again. 24s: pause kindly.
  function startNoTapTimer() {
    clearTimers();
    const token = S.token;
    const quiet = () => S.state === 'guiding' && token === S.token && !Voice.isListening() && !Voice.isSpeaking() && !S.yn;
    S.timers.push(setTimeout(() => { if (quiet()) say(stepText(currentStep())); }, 12000));
    S.timers.push(setTimeout(() => { if (quiet()) sayId('paused'); }, 24000));
  }

  // manual = the user tapped MAAai. With "Listen by itself" off, only a tap turns the mic on.
  async function listen(expect, manual) {
    S.expect = expect;
    if (Voice.mode() === 'typing') { setBubble('waiting'); showType(); return; }
    if (!manual && !pref('autoListen')) { setBubble('waiting'); setHeard(''); return; }
    setBubble('listening');
    setHeard(tr('listening'));
    const r = await Voice.listen({
      onPartial: (t) => setHeard(t),
      onLevel: (lv) => {
        const v = Math.min(1, lv * 12).toFixed(2);
        $('bubble').style.setProperty('--lv', v);
        $('caption').style.setProperty('--lv', v);
      }
    });
    setBubble('waiting');
    if (r.error === 'cancelled') return;
    return handle(r);
  }

  // Speech recognition code -> reply language.
  const REC_LANG = { 'en-IN': 'en', 'hi-IN': 'hi', 'gu-IN': 'gu' };

  // Names, dates and numbers say little about the language, so only requests and
  // commands (or Hindi script) switch the reply language.
  function updateLang(text) {
    // Gujarati was picked at the top: keep it, unless the person switches to Hindi script.
    if (S.lang === 'gu' && Voice.recLang && Voice.recLang() === 'gu-IN' && P.detectLang(text) !== 'hi') { labels(); return; }
    const lang = P.detectLang(text);
    const freeSpeech = S.expect === 'task' || S.expect === 'command';
    if (lang === 'hi' || lang === 'gu' || (freeSpeech && P.tokens(text).length >= 3)) S.lang = lang;
    labels();
  }

  async function handle(r) {
    if (r.error) return onListenError(r);
    const text = String(r.text || '').trim();
    if (!text) return onListenError({ error: 'no-speech' });
    S.silences = 0; S.netFails = 0;
    if (S.state === 'idle' || S.state === 'done') { S.state = 'asking'; S.expect = 'task'; }
    log('user', text, r);
    if (r.source !== 'typed') bump('spoken');
    setHeard(text);
    updateLang(text);

    if (P.isScam(text)) { clearTimers(); return sayId('scam'); }
    // A spoken message ("Beta, tum kahan ho?") is not a command, unless it is only a word or two.
    const saying = S.expect === 'field' && S.fieldStep && S.fieldStep.field === 'msg' && P.tokens(text).length > 2;
    const cmd = saying ? null : P.matchCommand(text);
    if (cmd === 'stop') return stop();
    const level = P.confidenceLevel(r.confidence);
    if (level === 'verylow' && r.noiseFloor > Voice.NOISE) return onListenError({ error: 'noise' });

    if ((S.expect === 'field' || S.expect === 'yesno') && (cmd === 'where' || cmd === 'back' || cmd === 'slow')) {
      return onCommand(text, cmd, level);
    }
    switch (S.expect) {
      case 'yesno': return onYesNo(text, level, cmd);
      case 'field': return onField(text, level, cmd);
      case 'command': return onCommand(text, cmd, level);
      default: return onTask(text, level);
    }
  }

  async function onListenError(r) {
    const lv = r.peak != null ? ` (mic loudest ${r.peak.toFixed(3)}, room ${Number(r.noiseFloor || 0).toFixed(3)})` : '';
    log('sys', 'listen: ' + r.error + lv + (r.detail ? ' · ' + r.detail : ''));
    setHeard('');
    switch (r.error) {
      case 'no-speech':
        S.silences++;
        if (S.silences <= 2) { await sayId('silence'); return listen(S.expect); }
        S.silences = 0;
        return sayId('silence_stop');
      case 'noise':
        showType();
        return sayId('noise');
      case 'offline':
        setBubble('error');
        return sayId('offline');
      case 'network':
        // The phone is online, but the speech service had a hiccup. Try again quietly once.
        S.netFails = (S.netFails || 0) + 1;
        if (S.netFails <= 1) { await sayId('voice_switch'); return listen(S.expect); }
        S.netFails = 0;
        setBubble('error');
        showType();
        return sayId('speech_down');
      case 'mic-blocked':
        showType();
        return sayId('mic_blocked');
      case 'fallback':
        // Whisper failed on the server. Voice has switched to browser speech; ask again.
        setModeBadge(Voice.mode());
        await sayId('voice_switch');
        return listen(S.expect);
      case 'key':
        showType();
        setHeard('Whisper key not set');
        return undefined;
      default:
        showType();
        return undefined;
    }
  }

  /* ---------- understanding the request ---------- */

  async function startConversation(manual) {
    resetTask();
    S.state = 'asking';
    Voice.chime();
    await sayId(S.greeted ? 'greet_short' : 'greet');
    S.greeted = true;
    if (S.state === 'asking') return listen('task', manual);
  }

  function confirmTaskText() {
    if (S.task === 'ride') {
      const to = S.place ? T.PLACE_SPOKEN[S.place][S.lang] : '';
      return tr('confirm_ride', { to });
    }
    if (S.task === 'chat') return tr('confirm_chat', { name: contactName() });
    return tr('confirm_' + S.task);
  }

  async function onTask(text, level) {
    hideCards();
    const intent = level === 'verylow' ? null : P.matchIntent(text);
    if (!intent) return failTask();
    S.fails = 0;
    S.task = intent.task;
    S.goal = text;
    S.history = [];
    S.place = P.extractPlace(text);
    if (S.place) Phone.setPlace(S.place);
    S.contact = S.task === 'chat' ? (P.extractContact(text) || 'rahul') : null;
    if (S.contact) Phone.setContact(S.contact);
    // Clear, simple, no money: skip the confirm step.
    if (level === 'high' && S.task === 'font') return beginTask();
    const msg = level === 'low' ? tr('low_conf_readback', { t: text }) : confirmTaskText();
    return askYesNo(msg, () => beginTask(), async () => {
      S.task = null;
      showCards();
      await sayId('pick_card_after_no');
    });
  }

  async function failTask() {
    S.fails++;
    if (S.fails >= 2) {
      S.fails = 0;
      showCards();
      showType();
      return sayId('cards');
    }
    await sayId('not_understood');
    return listen('task');
  }

  /* ---------- yes / no ---------- */

  async function askYesNo(text, onYes, onNo) {
    S.yn = { onYes, onNo, tries: 0, text };
    showYN(true);
    await say(text);
    if (S.yn && S.yn.text === text) return listen('yesno');
  }

  async function answerYN(ans) {
    const yn = S.yn;
    if (!yn) return;
    S.yn = null;
    showYN(false);
    if (Voice.isListening()) Voice.cancel();
    Voice.cancelSpeech();
    return ans === 'yes' ? yn.onYes() : yn.onNo();
  }

  async function onYesNo(text, level, cmd) {
    const yn = S.yn;
    if (!yn) return onCommand(text, cmd, level);
    if (cmd === 'repeat') { await say(yn.text); return listen('yesno'); }
    const a = level === 'verylow' ? null : P.yesNo(text);
    if (a) return answerYN(a);
    yn.tries++;
    if (yn.tries >= 2) return sayId('tap_yes_no');
    await sayId('yes_or_no');
    if (S.yn === yn) return listen('yesno');
  }

  /* ---------- guiding ---------- */

  function resetTask() {
    clearTimers();
    clearHighlight();
    showYN(false);
    hideCards();
    showPrivacy(false);
    setStep(0);
    S.task = null; S.contact = null; S.i = 0; S.fails = 0; S.fieldFails = 0; S.filled = {}; S.yn = null; S.fieldStep = null; S.tapped = null;
  }

  async function beginTask() {
    hideCards();
    S.state = 'guiding';
    S.i = 0;
    S.filled = {};
    S.fails = 0;
    await sayId('ok_looking');
    return plan();
  }

  // Work out the right step from what is on screen right now.
  async function plan() {
    if (S.state !== 'guiding' || !task()) return;
    S.token++;
    clearTimers();
    const t = task();
    if (S.i >= t.steps.length) return finish();
    const cur = Phone.current();
    if (t.steps[S.i].screen !== cur) {
      let j = t.steps.findIndex((s) => s.screen === cur);
      if (j < 0) {
        if (Phone.appOf(cur) === t.app) return guideBack();
        if (cur !== 'home') return guideHome();
        j = 0;
      }
      S.i = j;
    }
    while (S.i < t.steps.length && t.steps[S.i].kind === 'fill' && S.filled[t.steps[S.i].field] && t.steps[S.i].screen === cur) S.i++;
    return runStep();
  }

  async function guideBack() {
    setStep(0);
    S.expect = 'command';
    highlight(backId());
    return sayId('wrong_tap');
  }

  async function guideHome() {
    setStep(0);
    S.expect = 'command';
    highlight('nav-home');
    return sayId('wrong_app');
  }

  async function runStep() {
    const t = task();
    const step = t.steps[S.i];
    const id = targetOf(step);
    const token = S.token;
    setStep(S.i + 1, t.steps.length);
    showPrivacy(!!step.sensitive);
    // Look at the screen the way the Android app will: find the target in the accessibility tree.
    const nodes = seeScreen();
    const node = nodes.find((n) => n.id === id) || (step.label && A.findByLabel(nodes, step.label));
    log('sys', node ? `Saw ${nodes.length} nodes. Target: ${node.role} "${node.label}"` : `Saw ${nodes.length} nodes. Target not on screen.`);
    highlight(node ? node.id : id);
    const pre = tr('step_prefix', { n: S.i + 1, total: t.steps.length });

    if (step.kind === 'fill') return askField(step, pre);

    if (step.kind === 'confirm') {
      const fare = (Phone.PLACES[S.place || Phone.place() || 'station'] || {}).fare;
      const vars = { amount: fare, v: Phone.fields().msg, name: contactName() };
      return askYesNo(pre + ' ' + tr(step.confirm, vars), () => pressFor(step, id), async () => {
        if (step.redoOnNo) return redoField();
        clearHighlight();
        await sayId('not_sent');
        S.state = 'idle';
        setBubble('idle');
      });
    }

    S.expect = 'command';
    const text = step.kind === 'type' ? `${pre} ${tr('otp_self')} ${stepText(step)}` : `${pre} ${stepText(step)}`;
    await say(text);
    if (token === S.token) startNoTapTimer();
  }

  // After a clear yes, MAAai presses the button inside our own mock app.
  function pressFor(step, id) {
    S.tapped = id;
    Phone.press(id);
    setTimeout(async () => {
      if (S.state === 'guiding' && Phone.current() === step.screen && currentStep() === step) {
        // The app refused (for example a wrong OTP). Go back to the box.
        S.tapped = null;
        await say(T.phrase('otp_wrong', S.lang) || '');
        S.i = Math.max(0, S.i - 1);
        plan();
      }
    }, 500);
  }

  // "No, don't send that": clear the box and ask for the words again.
  async function redoField() {
    const t = task();
    let j = S.i - 1;
    while (j >= 0 && t.steps[j].kind !== 'fill') j--;
    if (j < 0) return plan();
    Phone.setField(t.steps[j].target, '');
    S.filled[t.steps[j].field] = false;
    S.i = j;
    await sayId('retry_field');
    return plan();
  }

  async function askField(step, pre) {
    S.fieldStep = step;
    S.fieldFails = 0;
    if (step.field === 'place' && S.place) {
      const label = T.PLACE_LABEL[S.place];
      Phone.setField('in-search', label);
      S.filled.place = true;
      S.fieldStep = null;
      await say(pre + ' ' + tr('typed_for_you', { v: label }));
      S.i++;
      return plan();
    }
    await say(pre + ' ' + tr(step.ask));
    if (S.fieldStep === step && !S.yn) return listen('field');
  }

  function parseField(field, text) {
    if (field === 'name') { const v = P.extractName(text); return v && { value: v, spoken: v }; }
    if (field === 'dob') { const d = P.extractDate(text); return d && { value: d.display, spoken: P.spokenDate(d, S.lang) }; }
    if (field === 'phone') { const v = P.extractPhone(text); return v && { value: v, spoken: v.split('').join(' ') }; }
    if (field === 'msg') { const v = P.extractMessage(text); return v && { value: v, spoken: v }; }
    if (field === 'place') {
      const p = P.extractPlace(text);
      if (!p) return null;
      S.place = p;
      Phone.setPlace(p);
      return { value: T.PLACE_LABEL[p], spoken: T.PLACE_LABEL[p] };
    }
    return null;
  }

  async function onField(text, level, cmd) {
    const step = S.fieldStep;
    if (!step) return onCommand(text, cmd, level);
    if (cmd === 'repeat') { await say(tr(step.ask)); return listen('field'); }
    const got = level === 'verylow' ? null : parseField(step.field, text);
    if (!got) {
      S.fieldFails++;
      if (S.fieldFails >= 2) {
        S.fieldFails = 0;
        S.expect = 'typed';
        highlight(step.target);
        const input = Phone.find(step.target);
        if (input) input.focus();
        return sayId('type_it');
      }
      await sayId('field_fail_' + step.field);
      return listen('field');
    }
    Phone.setField(step.target, got.value);
    // The place needs no read back, and the message is read back by the Send step.
    if (step.field === 'place' || step.field === 'msg') {
      S.filled[step.field] = true;
      S.fieldStep = null;
      S.i++;
      if (step.field === 'place') await sayId('good');
      return plan();
    }
    return askYesNo(tr('readback_' + step.field, { v: got.spoken }), async () => {
      S.filled[step.field] = true;
      S.fieldStep = null;
      S.i++;
      await sayId('good');
      return plan();
    }, async () => {
      Phone.setField(step.target, '');
      await sayId('retry_field');
      return listen('field');
    });
  }

  async function onCommand(text, cmd, level) {
    const step = currentStep();
    if (S.state !== 'guiding' || !step) return onTask(text, level);
    switch (cmd) {
      case 'repeat': return say(stepText(step) || (step.ask && tr(step.ask)) || (S.yn && S.yn.text), { rate: 0.7 });
      case 'slow': Voice.setRate(0.7); await sayId('slow_ok'); return runStep();
      case 'where': highlight(S.ringId || targetOf(step), true); return say(whereText(step));
      case 'back': highlight(backId()); return sayId('go_back');
      case 'done': return plan();
      default: break;
    }
    const intent = level !== 'verylow' && P.matchIntent(text);
    if (intent && intent.task !== S.task) { resetTask(); S.state = 'asking'; return onTask(text, level); }
    return sayId('what_now');
  }

  async function finish() {
    const t = task();
    clearTimers();
    clearHighlight();
    showPrivacy(false);
    setStep(0);
    S.state = 'done';
    S.task = null;
    setBubble('done');
    bump('tasks');
    bump('calls');
    confetti();
    await sayId(t.done, { name: contactName() });
    setTimeout(() => { if (S.state === 'done') { S.state = 'idle'; setBubble('idle'); } }, 2500);
  }

  async function stop() {
    if (Voice.isListening()) Voice.cancel();
    Voice.cancelSpeech();
    resetTask();
    S.state = 'idle';
    setBubble('idle');
    await sayId('stopped');
  }

  /* ---------- phone events: taps, wrong taps, typing ---------- */

  function validTyped(field, value) {
    if (field === 'name') return value.trim().length >= 2;
    if (field === 'dob') return !!P.extractDate(value);
    if (field === 'phone') return !!P.extractPhone(value);
    if (field === 'place') return value.trim().length >= 2;
    if (field === 'msg') return value.trim().length >= 1;
    return false;
  }

  Phone.on(async (ev) => {
    if (S.state !== 'guiding') return;
    const step = currentStep();
    const tid = step && targetOf(step);

    if (ev.type === 'tap') {
      if (tid && ev.id === tid && (step.kind === 'tap' || step.kind === 'confirm')) {
        S.tapped = tid;
        if (S.yn) { S.yn = null; showYN(false); if (Voice.isListening()) Voice.cancel(); }
      }
      return;
    }

    if (ev.type === 'navigate') {
      clearTimers();
      clearHighlight();
      showPrivacy(false);
      if (Voice.isListening()) Voice.cancel();
      if (S.yn) { S.yn = null; showYN(false); }
      S.fieldStep = null;
      const hit = S.tapped && S.tapped === tid;
      S.tapped = null;
      Voice.cancelSpeech();
      if (hit) { S.history.push('tapped ' + tid); S.i++; await sayId('good'); }
      return plan();
    }

    if (ev.type === 'input' && step && ev.id === tid) {
      if (step.kind === 'type' && ev.value.length >= 4) {
        clearTimers();
        S.i++;
        Voice.cancelSpeech();
        await sayId('good');
        return plan();
      }
      if (step.kind === 'slide' && Number(ev.value) >= 2) {
        clearTimers();
        clearTimeout(S.slideTimer);
        S.slideTimer = setTimeout(async () => { if (currentStep() === step) { S.i++; await sayId('good'); plan(); } }, 900);
      }
      return;
    }

    // Typed into a field after voice did not work.
    if (ev.type === 'change' && step && step.kind === 'fill' && ev.id === step.target && validTyped(step.field, ev.value)) {
      if (Voice.isListening()) Voice.cancel();
      if (S.yn) { S.yn = null; showYN(false); }
      if (step.field === 'place') { const p = P.extractPlace(ev.value); if (p) { S.place = p; Phone.setPlace(p); } }
      S.filled[step.field] = true;
      S.fieldStep = null;
      S.i++;
      await sayId('good');
      return plan();
    }
  });

  /* ---------- wiring ---------- */

  function onBubble() {
    if (Voice.isListening()) { Voice.finish(); return; }
    if (Voice.isSpeaking()) Voice.cancelSpeech();
    if (S.state === 'idle' || S.state === 'done') return startConversation(true);
    if (S.yn) return listen('yesno', true);
    if (S.fieldStep) return listen('field', true);
    if (S.state === 'asking') return listen('task', true);
    return listen('command', true);
  }

  function sendText(text) {
    if (!text || !text.trim()) return;
    if (Voice.isListening()) Voice.cancel();
    Voice.cancelSpeech();
    if (S.state === 'idle' || S.state === 'done') { resetTask(); S.state = 'asking'; S.expect = 'task'; }
    if (S.yn) S.expect = 'yesno';
    else if (S.fieldStep) S.expect = 'field';
    handle({ text, confidence: null, source: 'typed' });
  }

  function setModeBadge(mode) {
    const badge = $('mode-badge');
    const note = $('mode-note');
    if (mode === 'whisper') {
      badge.textContent = '🎙️ Voice: OpenAI Whisper';
      note.textContent = 'Whisper key is set. Speak in Hindi, Hinglish or English.';
    } else if (mode === 'browser') {
      badge.textContent = '🎙️ Voice: browser speech';
      note.textContent = 'Using the browser\'s own speech (no Whisper). Works best in Chrome.';
    } else {
      badge.textContent = '⌨️ Typing mode';
      note.textContent = 'This browser has no speech input. Open in Chrome, or type below.';
    }
    // The language picker in the top bar stays on in every mode: it also sets the reply language.
    $('mode-dot').className = 'dot dot-' + mode;
    note.textContent += Voice.natural() ? ' Replies use a natural OpenAI voice.' : ' Replies use the device voice.';
  }

  async function init() {
    Phone.init($('screen'));
    let cfg = { whisper: false };
    try { cfg = await (await fetch('api/config')).json(); } catch (e) { /* offline: browser mode */ }
    const mode = Voice.init(cfg);

    setModeBadge(mode);
    if (!window.isSecureContext) $('mode-note').textContent += ' The mic needs https or localhost.';

    $('lang-select').addEventListener('change', (e) => {
      Voice.setRecLang(e.target.value);
      S.lang = REC_LANG[e.target.value] || 'en';
      labels();
      updateQuick();
    });

    $('bubble').addEventListener('click', onBubble);
    $('btn-yes').addEventListener('click', () => { log('user', '(tapped) Yes'); answerYN('yes'); });
    $('btn-no').addEventListener('click', () => { log('user', '(tapped) No'); answerYN('no'); });
    $('act-repeat').addEventListener('click', () => onCommand('', 'repeat', 'high'));
    $('act-where').addEventListener('click', () => onCommand('', 'where', 'high'));
    $('act-stop').addEventListener('click', () => stop());
    $('act-type').addEventListener('click', () => { showType(); $('type-input').focus(); });
    $('type-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const v = $('type-input').value;
      $('type-input').value = '';
      sendText(v);
    });
    $('panel-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const v = $('panel-input').value;
      $('panel-input').value = '';
      sendText(v);
    });
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-say]');
      if (b) { sendText(b.dataset.say); return; }
      const seg = e.target.closest('.seg button');
      if (!seg) return;
      seg.parentElement.querySelectorAll('button').forEach((x) => {
        const on = x === seg;
        x.classList.toggle('on', on);
        x.setAttribute(x.dataset.tab ? 'aria-selected' : 'aria-checked', on);
      });
      if (seg.dataset.lang) {
        $('lang-select').value = seg.dataset.lang;
        $('lang-select').dispatchEvent(new Event('change'));
      }
      if (seg.dataset.tab) {
        $('tab-chat').hidden = seg.dataset.tab !== 'chat';
        $('tab-screen').hidden = seg.dataset.tab !== 'screen';
      }
    });
    updateQuick();

    // Dock the MAAai pill inside the caption card's top right corner, so it never covers
    // the app, the ringed target, Yes / No or the form fields. (Caption sits 58px from the bottom.)
    const placeBubble = () => {
      const cap = $('caption');
      const b = $('bubble');
      const inner = b.offsetParent.clientHeight;
      b.style.bottom = (cap.hidden ? 70 : inner - cap.offsetTop - 8 - b.offsetHeight) + 'px';
      $('privacy').style.bottom = (cap.hidden ? 70 : inner - cap.offsetTop + 8) + 'px';
      const el = S.ringId && Phone.find(S.ringId);
      if (el) fitTarget(el);
    };
    if (window.ResizeObserver) new ResizeObserver(placeBubble).observe($('caption'));
    new MutationObserver(placeBubble).observe($('caption'), { attributes: true, attributeFilter: ['hidden'] });
    new MutationObserver(placeBubble).observe($('privacy'), { attributes: true, attributeFilter: ['hidden'] });

    Phone.on(refreshTree);
    renderTree();
    labels();
    setMom('Tap MAAai and tell me what you want to do.');
    setBubble('idle');
  }

  window.MOM = { state: S, sendText, stop };
  document.addEventListener('DOMContentLoaded', init);
})();
