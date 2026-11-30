/*
 * The mock phone: a home screen and four small apps (RideNow, Pension Seva, Settings, Chat).
 * Every tappable thing has a data-id so MAAai can find it, circle it and watch for taps.
 * It emits events: tap, navigate, input, change.
 */
(function (root) {
  'use strict';

  const OTP_CODE = '4821';
  const FONT_SCALES = [1, 1.15, 1.3, 1.5];
  const PLACES = {
    station: { label: 'Railway Station', sub: 'Platform 1, main gate', fare: 120 },
    mandir: { label: 'Shiv Mandir', sub: 'Temple Road', fare: 90 },
    market: { label: 'Main Market', sub: 'Sadar Bazaar', fare: 70 },
    hospital: { label: 'City Hospital', sub: 'Ring Road', fare: 110 }
  };
  // Family in the Chat app. The last line is what shows under the name.
  const CONTACTS = {
    rahul: { label: 'Rahul (Beta)', avatar: '👨', color: '#5631d6', last: 'Maa, khana kha liya?' },
    priya: { label: 'Priya (Beti)', avatar: '👩', color: '#e85d75', last: 'Call karna jab free ho 🙏' },
    sunita: { label: 'Sunita Didi', avatar: '👵', color: '#f07c1b', last: 'Kal mandir chalenge?' }
  };
  const APP_OF = {
    'pension-home': 'pension', 'pension-form': 'pension', 'pension-otp': 'pension', 'pension-status': 'pension', 'pension-done': 'pension',
    'ride-home': 'ride', 'ride-search': 'ride', 'ride-offers': 'ride', 'ride-confirm': 'ride', 'ride-done': 'ride',
    settings: 'settings', display: 'settings', font: 'settings', wifi: 'settings', sound: 'settings',
    'chat-home': 'chat', 'chat-thread': 'chat', 'chat-sent': 'chat',
    other: 'other', home: 'home'
  };

  const state = {
    screen: 'home',
    stack: [],
    font: 0,
    fields: { name: '', dob: '', phone: '', otp: '', search: '', msg: '' },
    place: null,
    contact: null,
    otherApp: ''
  };
  const listeners = [];
  let screenEl;

  const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function bar(title, color) {
    return `<div class="appbar" style="background:${color}">
      <button class="appbar-back" data-id="app-back" aria-label="Back">←</button>
      <span>${title}</span></div>`;
  }

  const SCREENS = {
    home: () => `
      <div class="home">
        <div class="home-clock js-time">${clock()}</div>
        <div class="home-date js-date">${today()}</div>
        <div class="tiles">
          <button class="tile" data-id="app-ride" data-go="ride-home"><span class="tile-icon" style="background:#111">🚕</span>RideNow</button>
          <button class="tile" data-id="app-pension" data-go="pension-home"><span class="tile-icon" style="background:#f07c1b">🏛️</span>Pension Seva</button>
          <button class="tile" data-id="app-settings" data-go="settings"><span class="tile-icon" style="background:#8a8f98">⚙️</span>Settings</button>
          <button class="tile" data-id="app-camera" data-go="other" data-app="Camera"><span class="tile-icon" style="background:#3b4252">📷</span>Camera</button>
          <button class="tile" data-id="app-photos" data-go="other" data-app="Photos"><span class="tile-icon" style="background:#e85d75">🖼️</span>Photos</button>
          <button class="tile" data-id="app-chat" data-go="chat-home"><span class="tile-icon" style="background:#25a35a">💬</span>Chat</button>
        </div>
      </div>`,

    other: () => `${bar(esc(state.otherApp || 'App'), '#3b4252')}
      <div class="pad center muted">This is the ${esc(state.otherApp)} app.</div>`,

    'chat-home': () => `${bar('Chat', '#25a35a')}
      <div class="list chats">
        ${Object.keys(CONTACTS).map((k) => {
          const c = CONTACTS[k];
          return `<button class="row chat-row" data-id="contact-${k}" data-go="chat-thread" data-contact="${k}">
            <span class="avatar" style="background:${c.color}" aria-hidden="true">${c.avatar}</span>
            <span class="chat-meta"><b>${c.label}</b><small>${esc(c.last)}</small></span></button>`;
        }).join('')}
      </div>`,

    'chat-thread': () => {
      const c = CONTACTS[state.contact || 'rahul'];
      return `${bar(c.label, '#25a35a')}
        <div class="thread">
          <div class="msg in">${esc(c.last)}</div>
        </div>
        <div class="composer">
          <input class="input" data-id="in-msg" data-field="msg" placeholder="Message" value="${esc(state.fields.msg)}" autocomplete="off">
          <button class="send" data-id="btn-send-msg" data-go="chat-sent" data-guard="msg" aria-label="Send">➤</button>
        </div>
        <div class="form-error pad" id="form-error"></div>`;
    },

    'chat-sent': () => {
      const c = CONTACTS[state.contact || 'rahul'];
      return `${bar(c.label, '#25a35a')}
        <div class="thread">
          <div class="msg in">${esc(c.last)}</div>
          <div class="msg out">${esc(state.fields.msg)}<span class="ticks" aria-label="Seen">✓✓</span></div>
          <div class="msg in typing">❤️ Theek hai Maa. Dhyan rakhna.</div>
        </div>`;
    },

    'ride-home': () => `${bar('RideNow', '#111')}
      <div class="map"><div class="map-pin">📍</div><div class="map-label">You are here</div></div>
      <div class="pad">
        <button class="search-box" data-id="in-where" data-go="ride-search">🔍 Where to?</button>
        <div class="row-buttons">
          <button class="chip" data-id="btn-offers" data-go="ride-offers">🎁 Offers</button>
          <button class="chip" data-id="btn-history">🕘 Past rides</button>
        </div>
      </div>`,

    'ride-offers': () => `${bar('Offers', '#111')}
      <div class="pad"><div class="card">20% off on your next 3 rides. Code: SAFAR20</div></div>`,

    'ride-search': () => {
      const q = state.fields.search.toLowerCase();
      const list = Object.keys(PLACES)
        .filter((k) => !q || PLACES[k].label.toLowerCase().includes(q) || k.includes(q))
        .map((k) => `<button class="result" data-id="res-${k}" data-go="ride-confirm" data-place="${k}">
            <b>${PLACES[k].label}</b><small>${PLACES[k].sub}</small></button>`).join('');
      return `${bar('Where to?', '#111')}
        <div class="pad">
          <input class="input" data-id="in-search" data-field="search" placeholder="Type a place" value="${esc(state.fields.search)}" autocomplete="off">
          <div class="results">${list || '<div class="muted">No places found</div>'}</div>
        </div>`;
    },

    'ride-confirm': () => {
      const p = PLACES[state.place || 'station'];
      return `${bar('Confirm ride', '#111')}
        <div class="pad">
          <div class="card"><div class="muted">To</div><b>${p.label}</b><div class="muted">${p.sub}</div></div>
          <div class="card fare"><span>🚗 Mini, 4 seats</span><b>₹${p.fare}</b></div>
          <div class="muted small">Pay cash to the driver.</div>
          <button class="btn btn-green btn-big" data-id="btn-confirm-ride" data-go="ride-done">Confirm Ride</button>
          <button class="btn btn-plain" data-id="btn-change" data-back="1">Change place</button>
        </div>`;
    },

    'ride-done': () => `${bar('RideNow', '#111')}
      <div class="pad center">
        <div class="big-tick">✓</div>
        <h3>Driver Raju is on the way</h3>
        <div class="card">KA 01 AB 1234 · White Swift · 4 min</div>
      </div>`,

    'pension-home': () => `${bar('Pension Seva', '#f07c1b')}
      <div class="pad">
        <div class="card">Old age pension for people 60 years and above. ₹1,500 every month.</div>
        <button class="btn btn-green btn-big" data-id="btn-apply" data-go="pension-form">Apply for Pension</button>
        <button class="btn btn-plain" data-id="btn-status" data-go="pension-status">Check Status</button>
        <button class="btn btn-plain" data-id="btn-help">Help</button>
      </div>`,

    'pension-status': () => `${bar('Check Status', '#f07c1b')}
      <div class="pad"><div class="card muted">Enter your application number to check status.</div></div>`,

    'pension-form': () => `${bar('Pension Form', '#f07c1b')}
      <div class="pad form">
        <label>Full name<input class="input" data-id="in-name" data-field="name" value="${esc(state.fields.name)}" autocomplete="off"></label>
        <label>Date of birth<input class="input" data-id="in-dob" data-field="dob" placeholder="DD/MM/YYYY" value="${esc(state.fields.dob)}" autocomplete="off"></label>
        <label>Mobile number<input class="input" data-id="in-phone" data-field="phone" inputmode="numeric" value="${esc(state.fields.phone)}" autocomplete="off"></label>
        <div class="form-error" id="form-error"></div>
        <button class="btn btn-blue btn-big" data-id="btn-send-otp" data-go="pension-otp" data-guard="form">Send OTP</button>
      </div>`,

    'pension-otp': () => `${bar('Verify', '#f07c1b')}
      <div class="pad form">
        <div class="muted">We sent a 4 digit code to ${esc(state.fields.phone || 'your phone')}.</div>
        <label>OTP<input class="input otp" data-id="in-otp" data-field="otp" type="password" inputmode="numeric" maxlength="4" value="${esc(state.fields.otp)}" autocomplete="off"></label>
        <div class="form-error" id="form-error"></div>
        <button class="btn btn-green btn-big" data-id="btn-submit" data-go="pension-done" data-guard="otp">Submit</button>
      </div>`,

    'pension-done': () => `${bar('Pension Seva', '#f07c1b')}
      <div class="pad center">
        <div class="big-tick">✓</div>
        <h3>Application sent</h3>
        <div class="card">Ref no: PS-2026-0481<br>${esc(state.fields.name)}</div>
      </div>`,

    settings: () => `${bar('Settings', '#5b616b')}
      <div class="list">
        <button class="row" data-id="row-wifi" data-go="wifi">📶 Wi-Fi</button>
        <button class="row" data-id="row-sound" data-go="sound">🔊 Sound</button>
        <button class="row" data-id="row-display" data-go="display">☀️ Display</button>
        <button class="row" data-id="row-about">ℹ️ About phone</button>
      </div>`,

    wifi: () => `${bar('Wi-Fi', '#5b616b')}<div class="pad muted">Connected to Home_WiFi</div>`,
    sound: () => `${bar('Sound', '#5b616b')}<div class="pad muted">Ring volume: 70%</div>`,

    display: () => `${bar('Display', '#5b616b')}
      <div class="list">
        <button class="row" data-id="row-brightness">🔆 Brightness</button>
        <button class="row" data-id="row-font" data-go="font">🔠 Font size</button>
        <button class="row" data-id="row-dark">🌙 Dark theme</button>
      </div>`,

    font: () => `${bar('Font size', '#5b616b')}
      <div class="pad">
        <div class="card font-preview">Aa · This is how text will look.</div>
        <div class="slider-row"><span class="small">A</span>
          <input type="range" min="0" max="3" step="1" value="${state.font}" data-id="slider-font" data-field="font">
          <span class="large">A</span></div>
      </div>`
  };

  function emit(ev) {
    ev.screen = state.screen;
    listeners.forEach((fn) => { try { fn(ev); } catch (e) { console.error(e); } });
  }

  // The phone's own clock, so the time on screen is the real time.
  function clock() {
    const d = new Date();
    return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function today() {
    return new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  }
  function tick() {
    document.querySelectorAll('.phone .js-time').forEach((el) => { el.textContent = clock(); });
    document.querySelectorAll('.phone .js-date').forEach((el) => { el.textContent = today(); });
  }

  let openFrom = null;   // where the tapped app icon was, so the app zooms open from it
  function render() {
    screenEl.innerHTML = SCREENS[state.screen]();
    const phoneEl = screenEl.closest('.phone');
    if (phoneEl) phoneEl.classList.toggle('on-home', state.screen === 'home');
    screenEl.classList.remove('app-open');
    if (openFrom) {
      screenEl.style.setProperty('--ox', openFrom.x + 'px');
      screenEl.style.setProperty('--oy', openFrom.y + 'px');
      void screenEl.offsetWidth;   // restart the animation
      screenEl.classList.add('app-open');
      openFrom = null;
    }
    screenEl.style.setProperty('--fs', FONT_SCALES[state.font]);
    screenEl.scrollTop = 0;
  }

  function go(name, opts = {}) {
    if (!SCREENS[name]) return;
    if (!opts.replace && state.screen !== name) state.stack.push(state.screen);
    const from = state.screen;
    state.screen = name;
    if (name === 'pension-otp') showSms(`Pension Seva: Your OTP is ${OTP_CODE}. Do not share it with anyone.`);
    render();
    emit({ type: 'navigate', from, to: name });
  }

  function back() {
    if (!state.stack.length) return;
    const from = state.screen;
    state.screen = state.stack.pop();
    render();
    emit({ type: 'navigate', from, to: state.screen });
  }

  function home() {
    const from = state.screen;
    state.stack = [];
    state.screen = 'home';
    render();
    emit({ type: 'navigate', from, to: 'home' });
  }

  function guardOk(kind) {
    const errEl = screenEl.querySelector('#form-error');
    let msg = '';
    if (kind === 'form') {
      const f = state.fields;
      if (!f.name || !f.dob || !f.phone) msg = 'Please fill all three boxes.';
    }
    if (kind === 'otp' && state.fields.otp !== OTP_CODE) msg = 'The code is not right. Check the SMS.';
    if (kind === 'msg' && !state.fields.msg.trim()) msg = 'Write a message first.';
    if (errEl) errEl.textContent = msg;
    return !msg;
  }

  function onClick(e) {
    const el = e.target.closest('[data-id]');
    if (!el || !screenEl.contains(el) && !el.closest('.navbar')) return;
    const id = el.dataset.id;
    if (el.tagName === 'INPUT' && el.type !== 'range') { emit({ type: 'tap', id }); return; }
    if (el.type === 'range') return;
    ripple(el, e);
    if (el.classList.contains('tile')) {
      const a = el.getBoundingClientRect();
      const b = screenEl.getBoundingClientRect();
      openFrom = { x: Math.round(a.left + a.width / 2 - b.left), y: Math.round(a.top + a.height / 2 - b.top) };
    }
    emit({ type: 'tap', id });
    if (id === 'app-back' || id === 'nav-back' || el.dataset.back) return back();
    if (id === 'nav-home') return home();
    if (el.dataset.guard && !guardOk(el.dataset.guard)) return;
    if (el.dataset.place) state.place = el.dataset.place;
    if (el.dataset.app) state.otherApp = el.dataset.app;
    if (el.dataset.contact) { state.contact = el.dataset.contact; state.fields.msg = ''; }
    if (el.dataset.go) go(el.dataset.go);
  }

  // A soft circle where the finger landed, like Android.
  function ripple(el, e) {
    const phoneEl = screenEl.closest('.phone');
    if (!phoneEl || !e.clientX) return;
    const p = phoneEl.getBoundingClientRect();
    const r = document.createElement('span');
    r.className = 'tap-ripple';
    r.style.left = (e.clientX - p.left - phoneEl.clientLeft) + 'px';
    r.style.top = (e.clientY - p.top - phoneEl.clientTop) + 'px';
    phoneEl.appendChild(r);
    setTimeout(() => r.remove(), 500);
  }

  function onInput(e) {
    const el = e.target;
    if (!el.dataset || !el.dataset.field) return;
    const field = el.dataset.field;
    if (field === 'font') {
      state.font = Number(el.value);
      screenEl.style.setProperty('--fs', FONT_SCALES[state.font]);
    } else {
      state.fields[field] = el.value;
      if (field === 'search') refreshResults();
    }
    emit({ type: 'input', id: el.dataset.id, value: el.value });
  }

  function onChange(e) {
    const el = e.target;
    if (el.dataset && el.dataset.id) emit({ type: 'change', id: el.dataset.id, value: el.value });
  }

  // Re-render the search results without losing focus in the box.
  function refreshResults() {
    const input = screenEl.querySelector('[data-id="in-search"]');
    const pos = input ? input.selectionStart : null;
    render();
    const again = screenEl.querySelector('[data-id="in-search"]');
    if (again && pos !== null) { again.focus(); again.setSelectionRange(pos, pos); }
  }

  function setField(id, value) {
    const el = screenEl.querySelector(`[data-id="${id}"]`);
    if (!el || !el.dataset.field) return;
    state.fields[el.dataset.field] = value;
    el.value = value;
    if (el.dataset.field === 'search') refreshResults();
    const fresh = screenEl.querySelector(`[data-id="${id}"]`);
    if (fresh) { fresh.classList.add('filled'); setTimeout(() => fresh.classList.remove('filled'), 900); }
  }

  // MAAai presses a button for the user, only after a clear spoken yes.
  function press(id) {
    const el = find(id);
    if (el) el.click();
  }

  function find(id) {
    return document.querySelector(`.phone [data-id="${id}"]`);
  }

  function showSms(text) {
    const sms = document.getElementById('sms');
    if (!sms) return;
    // Looks like a real notification banner. Tap it to close.
    const cut = text.indexOf(': ');
    sms.innerHTML = '<div class="sms-head"><span class="sms-app" aria-hidden="true">💬</span>Messages<span class="sms-time">now</span></div>' +
      '<div class="sms-title"></div><div class="sms-body"></div>';
    sms.querySelector('.sms-title').textContent = cut > 0 ? text.slice(0, cut) : 'Message';
    sms.querySelector('.sms-body').textContent = cut > 0 ? text.slice(cut + 2) : text;
    sms.onclick = () => { sms.hidden = true; };
    sms.hidden = false;
    clearTimeout(showSms.t);
    showSms.t = setTimeout(() => { sms.hidden = true; }, 15000);
  }

  function init(el) {
    screenEl = el;
    const phoneEl = el.closest('.phone');
    phoneEl.addEventListener('click', onClick);
    el.addEventListener('input', onInput);
    el.addEventListener('change', onChange);
    render();
    tick();
    setInterval(tick, 15000);
  }

  root.Phone = {
    init, go, back, home, press, find, setField, render,
    on: (fn) => listeners.push(fn),
    current: () => state.screen,
    appOf: (screen) => APP_OF[screen || state.screen] || 'other',
    fontLevel: () => state.font,
    place: () => state.place,
    setPlace: (p) => { state.place = p; },
    contact: () => state.contact,
    setContact: (c) => { state.contact = c; },
    fields: () => Object.assign({}, state.fields),
    PLACES, CONTACTS, OTP_CODE
  };
})(self);
