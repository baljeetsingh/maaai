/*
 * MOM.ai speech parsing. Pure functions only: text in, values out.
 * Works in the browser (window.MomParse) and in Node (require) for tests.
 * Handles Indian English, Hindi (Devanagari) and Hinglish (Hindi in Latin script).
 */
(function (root) {
  'use strict';

  const DEV = /[ऀ-ॿ]/;
  const GUJ = /[઀-૿]/;

  const HINGLISH_WORDS = new Set([
    'mujhe', 'mera', 'meri', 'mere', 'hai', 'hain', 'karna', 'karni', 'karo', 'chahiye',
    'kaise', 'kya', 'nahin', 'nahi', 'haan', 'ji', 'bada', 'badi', 'gaadi', 'gadi', 'chalo',
    'jana', 'jaana', 'naam', 'bharna', 'gaya', 'gayi', 'liye', 'mein', 'aur', 'theek', 'thik',
    'ruko', 'bas', 'phir', 'dobara', 'kahan', 'peeche', 'boliye', 'akshar', 'sahi', 'galat',
    'kijiye', 'dijiye', 'apna', 'apni', 'hoon', 'raha', 'rahi', 'tha', 'thi', 'wala', 'wali'
  ]);

  // Devanagari digits to ASCII digits.
  function asciiDigits(text) {
    return String(text || '').replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x0966));
  }

  function normalize(text) {
    return asciiDigits(text).toLowerCase()
      .replace(/[.,!?;:"()\[\]{}।|]/g, ' ')
      .replace(/['’]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function tokens(text) {
    const n = normalize(text);
    return n ? n.split(' ') : [];
  }

  // True if any keyword appears as a whole word (Latin) or substring (Devanagari).
  function hasAny(text, list) {
    return countAny(text, list) > 0;
  }

  function countAny(text, list) {
    const n = ' ' + normalize(text) + ' ';
    let count = 0;
    for (const k of list) {
      if (DEV.test(k) ? n.includes(k) : n.includes(' ' + k + ' ')) count++;
    }
    return count;
  }

  // 'hi' for Devanagari or Gujarati script, 'hinglish' for Hindi words in Latin script, else 'en'.
  function detectLang(text) {
    if (DEV.test(text) || GUJ.test(text)) return 'hi';
    const hits = tokens(text).filter((w) => HINGLISH_WORDS.has(w)).length;
    return hits >= 1 ? 'hinglish' : 'en';
  }

  const INTENTS = {
    pension: ['pension', 'pention', 'pensioner', 'form', 'apply', 'aavedan', 'avedan', 'vridha', 'old age',
      'पेंशन', 'पैंशन', 'फॉर्म', 'फार्म', 'फ़ॉर्म', 'आवेदन', 'वृद्धा'],
    ride: ['ride', 'cab', 'taxi', 'auto', 'gaadi', 'gadi', 'car', 'book', 'station', 'mandir', 'temple',
      'market', 'bazaar', 'bazar', 'hospital', 'jana', 'jaana', 'chalo',
      'जाना', 'चलो', 'गाड़ी', 'गाड़ी', 'गाडी', 'टैक्सी', 'ऑटो', 'कैब', 'राइड', 'स्टेशन', 'मंदिर', 'बाजार', 'बाज़ार', 'अस्पताल', 'बुक'],
    font: ['font', 'letters', 'letter', 'text', 'akshar', 'bada', 'bade', 'badi', 'mota', 'size', 'bigger',
      'zoom', 'padh', 'dikhta', 'dikhai', 'chhote', 'chhota',
      'अक्षर', 'बड़ा', 'बड़ा', 'बड़े', 'बड़े', 'बडा', 'मोटा', 'पढ़', 'पढ़', 'फॉन्ट', 'साइज़', 'साइज', 'छोटे']
  };

  function matchIntent(text) {
    let best = null;
    for (const task of Object.keys(INTENTS)) {
      const score = countAny(text, INTENTS[task]);
      if (score > 0 && (!best || score > best.score)) best = { task, score };
    }
    return best;
  }

  const COMMANDS = {
    stop: ['stop', 'ruko', 'ruk jao', 'ruk jaiye', 'bas', 'band karo', 'cancel', 'रुको', 'रुक जाओ', 'रुकिए', 'बस', 'बंद करो'],
    back: ['back', 'go back', 'peeche', 'piche', 'wapas', 'पीछे', 'वापस'],
    repeat: ['repeat', 'again', 'phir se', 'fir se', 'dobara', 'kya bola', 'pardon', 'फिर से', 'दोबारा', 'क्या बोला'],
    slow: ['slow', 'slowly', 'dheere', 'dhire', 'aaram se', 'धीरे', 'आराम से'],
    where: ['where', 'kahan', 'kaha', 'kidhar', 'dikh nahi', 'dikh nahin', 'cant see', 'cannot see', 'कहाँ', 'कहां', 'किधर', 'दिख नहीं'],
    done: ['done', 'i did it', 'did it', 'ho gaya', 'kar diya', 'हो गया', 'कर दिया']
  };

  function matchCommand(text) {
    for (const cmd of Object.keys(COMMANDS)) {
      if (hasAny(text, COMMANDS[cmd])) return cmd;
    }
    return null;
  }

  // Someone on a call asking for an OTP is the classic scam.
  function isScam(text) {
    return hasAny(text, ['otp', 'ओटीपी', 'o t p']) &&
      hasAny(text, ['call', 'phone', 'fone', 'maang', 'mang', 'maangi', 'maang raha', 'ask', 'asking', 'asked',
        'share', 'bata', 'batao', 'bank', 'फोन', 'फ़ोन', 'कॉल', 'माँग', 'मांग', 'बता', 'बैंक']);
  }

  const NO = ['no', 'nope', 'nahin', 'nahi', 'nai', 'na', 'galat', 'wrong', 'mat', 'नहीं', 'नही', 'ना', 'गलत', 'मत'];
  const YES = ['yes', 'yeah', 'yep', 'ya', 'haan', 'han', 'haa', 'ha', 'ji', 'theek', 'thik', 'sahi', 'ok', 'okay',
    'correct', 'right', 'bilkul', 'kar do', 'bhej do', 'book karo', 'confirm',
    'हाँ', 'हां', 'हा', 'जी', 'ठीक', 'सही', 'बिल्कुल', 'भेज दो', 'कर दो', 'ओके'];

  // 'yes', 'no' or null. "No" wins, so "sahi nahi hai" is a no.
  function yesNo(text) {
    if (hasAny(text, NO)) return 'no';
    if (hasAny(text, YES)) return 'yes';
    return null;
  }

  const NUM_WORDS = {
    zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
    nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
    shunya: 0, sunya: 0, shoonya: 0, shuniya: 0, ek: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, chhah: 6,
    che: 6, chah: 6, saat: 7, sat: 7, aath: 8, ath: 8, nau: 9, das: 10, dus: 10, gyarah: 11, barah: 12, baarah: 12,
    terah: 13, chaudah: 14, pandrah: 15, solah: 16, satrah: 17, atharah: 18, unnis: 19, unnees: 19, bees: 20, bis: 20,
    ikkis: 21, ikkees: 21, bais: 22, baees: 22, teis: 23, tees_teen: 23, chaubis: 24, chaubees: 24, pachchis: 25,
    pachees: 25, chhabbis: 26, sattais: 27, atthais: 28, untis: 29, tees: 30, tis: 30, ikattis: 31, ikattees: 31,
    iktalis: 41, bayalis: 42, taintalis: 43, chavalis: 44, paintalis: 45, chhiyalis: 46, saintalis: 47, adtalis: 48,
    unchas: 49, chalis: 40, chalees: 40, pachas: 50, pachaas: 50, ikyavan: 51, bavan: 52, tirpan: 53, chauvan: 54,
    pachpan: 55, chhappan: 56, sattavan: 57, atthavan: 58, unsath: 59, saath: 60, sath: 60, iksath: 61, basath: 62,
    baasath: 62, tirsath: 63, chausath: 64, painsath: 65, chhiyasath: 66, sadsath: 67, adsath: 68, unhattar: 69,
    sattar: 70, assi: 80, nabbe: 90,
    'शून्य': 0, 'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'छह': 6, 'छः': 6, 'छे': 6, 'सात': 7,
    'आठ': 8, 'नौ': 9, 'दस': 10, 'ग्यारह': 11, 'बारह': 12, 'तेरह': 13, 'चौदह': 14, 'पंद्रह': 15, 'पन्द्रह': 15,
    'सोलह': 16, 'सत्रह': 17, 'अठारह': 18, 'उन्नीस': 19, 'बीस': 20, 'इक्कीस': 21, 'बाईस': 22, 'तेईस': 23,
    'चौबीस': 24, 'पच्चीस': 25, 'छब्बीस': 26, 'सत्ताईस': 27, 'अट्ठाईस': 28, 'उनतीस': 29, 'तीस': 30, 'इकतीस': 31,
    'चालीस': 40, 'इकतालीस': 41, 'बयालीस': 42, 'तैंतालीस': 43, 'चवालीस': 44, 'पैंतालीस': 45, 'छियालीस': 46,
    'सैंतालीस': 47, 'अड़तालीस': 48, 'उनचास': 49, 'पचास': 50, 'इक्यावन': 51, 'बावन': 52, 'तिरपन': 53, 'चौवन': 54,
    'पचपन': 55, 'छप्पन': 56, 'सत्तावन': 57, 'अट्ठावन': 58, 'उनसठ': 59, 'साठ': 60, 'इकसठ': 61, 'बासठ': 62,
    'तिरसठ': 63, 'चौंसठ': 64, 'पैंसठ': 65, 'छियासठ': 66, 'सड़सठ': 67, 'अड़सठ': 68, 'उनहत्तर': 69, 'सत्तर': 70,
    'अस्सी': 80, 'नब्बे': 90
  };
  const HUNDRED = new Set(['sau', 'so', 'hundred', 'सौ']);

  // Turn tokens into a list of numbers. "sixty five" -> 65, "19 sau 60" -> [1900, 60].
  // Digit strings stay strings so phone numbers keep leading zeros.
  function numberList(toks) {
    const out = [];
    let lastWasTens = false;
    for (const raw of toks) {
      const w = raw.replace(/(st|nd|rd|th)$/, (m) => (/^\d+(st|nd|rd|th)$/.test(raw) ? '' : m));
      if (HUNDRED.has(w)) {
        if (out.length) out[out.length - 1] = Number(out[out.length - 1]) * 100;
        lastWasTens = false;
        continue;
      }
      if (/^\d+$/.test(w)) { out.push(w); lastWasTens = false; continue; }
      if (Object.prototype.hasOwnProperty.call(NUM_WORDS, w)) {
        const v = NUM_WORDS[w];
        if (lastWasTens && v > 0 && v < 10) {
          out[out.length - 1] = Number(out[out.length - 1]) + v;
          lastWasTens = false;
        } else {
          out.push(v);
          lastWasTens = v >= 20 && v % 10 === 0 && v < 100;
        }
      }
    }
    return out;
  }

  // 10 digit Indian mobile number, or null. Handles "double five", "+91", spoken digits.
  function extractPhone(text) {
    const toks = tokens(text.replace(/[-+]/g, ' '));
    const expanded = [];
    let mult = 1;
    for (const w of toks) {
      if (w === 'double' || w === 'डबल') { mult = 2; continue; }
      if (w === 'triple' || w === 'ट्रिपल') { mult = 3; continue; }
      const nums = numberList([w]);
      if (!nums.length) continue;
      const s = String(nums[0]);
      expanded.push(mult > 1 && s.length === 1 ? s.repeat(mult) : s);
      mult = 1;
    }
    let digits = expanded.join('');
    if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
    if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
    return /^[6-9]\d{9}$/.test(digits) ? digits : null;
  }

  const MONTHS = {
    january: 1, jan: 1, february: 2, feb: 2, march: 3, mar: 3, april: 4, apr: 4, may: 5, june: 6, jun: 6,
    july: 7, jul: 7, august: 8, aug: 8, september: 9, sep: 9, sept: 9, october: 10, oct: 10, november: 11,
    nov: 11, december: 12, dec: 12, janvari: 1, farvari: 2, aprail: 4, mai: 5, julai: 7, agast: 8,
    sitambar: 9, aktubar: 10, navambar: 11, disambar: 12,
    'जनवरी': 1, 'फरवरी': 2, 'फ़रवरी': 2, 'मार्च': 3, 'अप्रैल': 4, 'मई': 5, 'जून': 6, 'जुलाई': 7, 'अगस्त': 8,
    'सितंबर': 9, 'सितम्बर': 9, 'अक्टूबर': 10, 'नवंबर': 11, 'नवम्बर': 11, 'दिसंबर': 12, 'दिसम्बर': 12
  };
  const MONTH_NAMES = {
    en: ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    hi: ['', 'जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर']
  };

  function makeDate(day, month, year, nowYear) {
    const maxYear = nowYear || new Date().getFullYear();
    if (!(day >= 1 && day <= 31 && month >= 1 && month <= 12 && year >= 1900 && year <= maxYear)) return null;
    const dd = String(day).padStart(2, '0');
    const mm = String(month).padStart(2, '0');
    return { day, month, year, display: `${dd}/${mm}/${year}`, iso: `${year}-${mm}-${dd}` };
  }

  function parseYear(toks) {
    const nums = numberList(toks).map(Number);
    if (!nums.length) return null;
    if (nums[0] >= 1000) {
      return nums[0] % 100 === 0 && nums.length > 1 && nums[1] < 100 ? nums[0] + nums[1] : nums[0];
    }
    if ((nums[0] === 19 || nums[0] === 20) && nums.length > 1 && nums[1] < 100) return nums[0] * 100 + nums[1];
    if (nums.length === 1 && nums[0] < 100) return nums[0] > 30 ? 1900 + nums[0] : 2000 + nums[0];
    return null;
  }

  // "10 March 1960", "dus march unnees sau saath", "10/03/1960", "१० मार्च १९६०".
  function extractDate(text, nowYear) {
    const s = asciiDigits(text);
    const m = s.match(/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{2,4})/);
    if (m) {
      let y = Number(m[3]);
      if (y < 100) y = y > 30 ? 1900 + y : 2000 + y;
      return makeDate(Number(m[1]), Number(m[2]), y, nowYear);
    }
    const toks = tokens(s);
    const mi = toks.findIndex((w) => Object.prototype.hasOwnProperty.call(MONTHS, w));
    if (mi < 0) return null;
    const before = numberList(toks.slice(0, mi)).map(Number);
    const day = before.length ? before[before.length - 1] : null;
    const year = parseYear(toks.slice(mi + 1));
    if (!day || !year) return null;
    return makeDate(day, MONTHS[toks[mi]], year, nowYear);
  }

  function spokenDate(d, lang) {
    const names = lang === 'hi' ? MONTH_NAMES.hi : MONTH_NAMES.en;
    return `${d.day} ${names[d.month]} ${d.year}`;
  }

  const NAME_PREFIX = [
    /^(my name is|my name|name is|i am|im|this is)\s+/i,
    /^(mera naam|mera nam|mera name|naam|name)\s+/i,
    /^(मेरा नाम|नाम)\s+/
  ];
  const NAME_SUFFIX = /\s+(hai|hain|he|है|हैं)$/i;

  function extractName(text) {
    let s = String(text || '').replace(/[.,!?।]/g, ' ').replace(/['’]/g, '').replace(/\s+/g, ' ').trim();
    for (const r of NAME_PREFIX) s = s.replace(r, '');
    s = s.replace(NAME_SUFFIX, '').trim();
    if (s.length < 2 || s.split(' ').length > 5 || /\d/.test(s)) return null;
    return s.split(' ')
      .map((w) => (DEV.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
      .join(' ');
  }

  const PLACES = {
    station: ['station', 'railway', 'stesan', 'स्टेशन', 'रेलवे'],
    mandir: ['mandir', 'temple', 'मंदिर'],
    market: ['market', 'bazaar', 'bazar', 'baazar', 'बाजार', 'बाज़ार', 'मार्केट'],
    hospital: ['hospital', 'aspatal', 'haspatal', 'अस्पताल', 'हॉस्पिटल']
  };

  function extractPlace(text) {
    for (const key of Object.keys(PLACES)) {
      if (hasAny(text, PLACES[key])) return key;
    }
    return null;
  }

  // Map a 0..1 confidence to a level. null means the engine gave none, so trust it.
  function confidenceLevel(conf) {
    if (conf === null || conf === undefined || Number.isNaN(conf)) return 'high';
    if (conf < 0.3) return 'verylow';
    if (conf < 0.55) return 'low';
    return 'high';
  }

  const api = {
    normalize, tokens, hasAny, detectLang, matchIntent, matchCommand, isScam, yesNo,
    extractPhone, extractDate, spokenDate, extractName, extractPlace, confidenceLevel, numberList
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MomParse = api;
})(typeof self !== 'undefined' ? self : this);
