/**
 * MAAai speech parsing. Pure functions only: text in, values out. No I/O, no globals read.
 * Works in the browser (window.MomParse) and in Node (require) for tests.
 * Handles Indian English, Hindi (Devanagari) and Hinglish (Hindi in Latin script).
 *
 * Old functions keep their old return shapes, so guide.js keeps working.
 * New "check" functions (checkPhone, checkDob) return { ok, value, reason } so the UI
 * can say why an answer was not accepted. reasonText() turns a reason into simple words.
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
    'kijiye', 'dijiye', 'apna', 'apni', 'hoon', 'raha', 'rahi', 'tha', 'thi', 'wala', 'wali',
    'zara', 'jara', 'bhaiya', 'bhaiyya', 'achha', 'acha', 'yaar', 'bolo', 'batao', 'dikhao', 'wapas',
    'dheere', 'bilkul', 'haanji', 'nahin', 'karwa', 'karwao', 'bulao', 'bulana', 'chahta', 'chahti'
  ]);

  // Polite or thinking words that carry no meaning for the task.
  const FILLERS = new Set([
    'ji', 'jee', 'zara', 'jara', 'please', 'plz', 'pls', 'kripya', 'bhaiya', 'bhaiyya', 'bhai', 'beta',
    'didi', 'sir', 'madam', 'arre', 'are', 'achha', 'acha', 'umm', 'um', 'uh', 'hmm', 'matlab', 'yaar',
    'जी', 'ज़रा', 'जरा', 'कृपया', 'भैया', 'भाई', 'बेटा', 'दीदी', 'अरे', 'अच्छा'
  ]);

  /**
   * Turn Devanagari (०-९) and Gujarati (૦-૯) digits into ASCII digits (0-9).
   * @param {string} text
   * @returns {string}
   */
  function asciiDigits(text) {
    return String(text || '')
      .replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x0966))
      .replace(/[૦-૯]/g, (c) => String(c.charCodeAt(0) - 0x0AE6));
  }

  /**
   * Lower case, ASCII digits, no punctuation, single spaces.
   * @param {string} text
   * @returns {string}
   */
  function normalize(text) {
    return asciiDigits(text).toLowerCase()
      .replace(/[.,!?;:"()\[\]{}।|]/g, ' ')
      .replace(/['’]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Split text into normalized words.
   * @param {string} text
   * @returns {string[]}
   */
  function tokens(text) {
    const n = normalize(text);
    return n ? n.split(' ') : [];
  }

  /**
   * Collapse letters said long: "haaan" -> "han", "nahiii" -> "nahi".
   * @param {string} word
   * @returns {string}
   */
  function squash(word) {
    return String(word || '').replace(/(.)\1+/g, '$1');
  }

  /**
   * Remove polite and thinking words ("ji", "zara", "please", "bhaiya").
   * @param {string} text
   * @returns {string} normalized text without fillers
   */
  function stripFillers(text) {
    return tokens(text).filter((w) => !FILLERS.has(w)).join(' ');
  }

  /**
   * True if any keyword appears as a whole word (Latin) or substring (Devanagari).
   * Long vowels do not matter: "haaan" matches "haan".
   * @param {string} text
   * @param {string[]} list keywords
   * @returns {boolean}
   */
  function hasAny(text, list) {
    return countAny(text, list) > 0;
  }

  // Hindi keywords, and Gujarati ones of 4+ letters, may match inside a word ("પેન્શનનું").
  // Short Gujarati words like "હા" and "ના" must stand alone, so "નામ" is never a no.
  function inside(k) {
    return DEV.test(k) || (GUJ.test(k) && k.length >= 4);
  }

  function countAny(text, list) {
    const n = ' ' + normalize(text) + ' ';
    const sq = squash(n);
    let count = 0;
    for (const k of list) {
      if (inside(k) ? n.includes(k) : (n.includes(' ' + k + ' ') || sq.includes(' ' + squash(k) + ' '))) count++;
    }
    return count;
  }

  /**
   * Edit distance with swaps (optimal string alignment). "pensoin" -> "pension" is 1.
   * @param {string} a
   * @param {string} b
   * @returns {number}
   */
  function editDistance(a, b) {
    const m = a.length;
    const n = b.length;
    const d = [];
    for (let i = 0; i <= m; i++) { d.push([i]); }
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[m][n];
  }

  /**
   * A rough "sounds like" key for Latin words, tuned for Hindi spoken in English letters.
   * "pinshan" and "pension" both give "pnsn". "stashan" and "station" both give "stsn".
   * @param {string} word
   * @returns {string}
   */
  function soundKey(word) {
    let s = squash(String(word || '').toLowerCase());
    s = s.replace(/tion|sion/g, 'shan')
      .replace(/chh|ch/g, 'C').replace(/sh/g, 's').replace(/ph/g, 'f')
      .replace(/([kgtdbj])h/g, '$1').replace(/ck|c|q/g, 'k').replace(/z/g, 'j').replace(/w/g, 'v').replace(/x/g, 'ks');
    s = s.charAt(0) + s.slice(1).replace(/[aeiouy]/g, '');
    return squash(s);
  }

  /**
   * True if a heard word is probably a misheard keyword. Both must be Latin letters and
   * start with the same letter. Long keywords allow one or two typos, or the same sound key.
   * Short words are never fuzzy, so "no" never turns into "na" by accident.
   * @param {string} word what was heard
   * @param {string} keyword what we look for
   * @returns {boolean}
   */
  function fuzzyWord(word, keyword) {
    if (!/^[a-z]+$/.test(word) || !/^[a-z]+$/.test(keyword)) return false;
    if (word.length < 4 || keyword.length < 5 || word[0] !== keyword[0]) return false;
    if (word === keyword) return true;
    const limit = keyword.length >= 9 ? 2 : keyword.length >= 6 ? 1 : 0;
    if (limit && Math.abs(word.length - keyword.length) <= limit && editDistance(word, keyword) <= limit) return true;
    const key = soundKey(keyword);
    return key.length >= 4 && soundKey(word) === key;
  }

  // Score a keyword list: 1 per exact keyword, 0.5 per misheard word.
  // A heard word counts once: "pension" does not also count as a misheard "pention".
  function scoreList(text, toks, list) {
    let score = 0;
    let fuzzy = false;
    const words = [];
    const exact = [];
    for (const k of list) {
      if (exact.includes(squash(k))) continue; // "gaadi" and "gadi" are one word
      if (countAny(text, [k]) > 0) { score += 1; words.push(k); exact.push(squash(k)); }
    }
    const used = new Set();
    for (const k of list) {
      if (k.includes(' ') || DEV.test(k) || GUJ.test(k) || exact.includes(squash(k))) continue;
      const hit = toks.find((t) => !used.has(t) && !exact.includes(squash(t)) && fuzzyWord(t, k));
      if (hit) { used.add(hit); score += 0.5; fuzzy = true; words.push(hit); }
    }
    return { score, fuzzy, words };
  }

  /**
   * Which language the person spoke.
   * @param {string} text
   * @returns {'hi'|'gu'|'hinglish'|'en'} 'hi' for Devanagari, 'gu' for Gujarati script,
   *   'hinglish' for Hindi words in Latin script, else 'en'.
   */
  function detectLang(text) {
    if (GUJ.test(text)) return 'gu';
    if (DEV.test(text)) return 'hi';
    const hits = tokens(text).filter((w) => HINGLISH_WORDS.has(w)).length;
    return hits >= 1 ? 'hinglish' : 'en';
  }

  const INTENTS = {
    pension: ['pension', 'pention', 'pensioner', 'form', 'apply', 'aavedan', 'avedan', 'vridha', 'vriddha', 'old age',
      'budhapa', 'budhape', 'retirement', 'retired', 'senior citizen', 'yojana', 'scheme', 'sarkari paisa',
      'पेंशन', 'पैंशन', 'फॉर्म', 'फार्म', 'फ़ॉर्म', 'आवेदन', 'वृद्धा', 'वृद्धावस्था', 'बुढ़ापा', 'बुढ़ापे', 'योजना',
      'પેન્શન', 'પેંશન', 'ફોર્મ', 'અરજી', 'યોજના', 'વૃદ્ધ'],
    ride: ['ride', 'cab', 'taxi', 'auto', 'gaadi', 'gadi', 'car', 'book', 'station', 'mandir', 'temple',
      'market', 'bazaar', 'bazar', 'hospital', 'jana', 'jaana', 'chalo', 'rickshaw', 'riksha', 'rikshaw',
      'uber', 'ola', 'airport', 'bus stand', 'le chalo', 'pahuncha', 'pahunchna', 'pahunchao', 'chhod do',
      'gaadi bulao', 'drop',
      'जाना', 'चलो', 'गाड़ी', 'गाड़ी', 'गाडी', 'टैक्सी', 'ऑटो', 'कैब', 'राइड', 'स्टेशन', 'मंदिर', 'बाजार', 'बाज़ार',
      'अस्पताल', 'बुक', 'रिक्शा', 'पहुंचा', 'पहुँचा', 'छोड़',
      'ગાડી', 'રિક્ષા', 'રીક્ષા', 'ટેક્સી', 'સ્ટેશન', 'મંદિર', 'બજાર', 'હોસ્પિટલ', 'દવાખાન', 'જવું', 'જવુ', 'જાવું', 'બુક', 'પહોંચ'],
    chat: ['message', 'messages', 'msg', 'massage', 'whatsapp', 'chat', 'bhejo', 'bhejna', 'bhej do', 'likh do',
      'beta', 'bete', 'beti', 'son', 'daughter', 'family', 'sandesh', 'rahul', 'priya', 'didi', 'batana', 'bata do',
      'मैसेज', 'मेसेज', 'संदेश', 'भेजो', 'भेजना', 'भेज दो', 'बेटा', 'बेटे', 'बेटी', 'राहुल', 'प्रिया',
      'મેસેજ', 'સંદેશ', 'મોકલ', 'દીકરો', 'દીકરા', 'દીકરી', 'રાહુલ', 'પ્રિયા'],
    font: ['font', 'letters', 'letter', 'text', 'akshar', 'bada', 'bade', 'badi', 'mota', 'size', 'bigger',
      'zoom', 'padh', 'dikhta', 'dikhai', 'chhote', 'chhota', 'larger', 'large', 'enlarge', 'magnify',
      'likhai', 'chashma', 'nazar', 'aankh', 'aankhen',
      'अक्षर', 'बड़ा', 'बड़ा', 'बड़े', 'बड़े', 'बडा', 'मोटा', 'पढ़', 'पढ़', 'फॉन्ट', 'साइज़', 'साइज', 'छोटे',
      'लिखाई', 'चश्मा', 'नज़र', 'नजर', 'आँख', 'आंख',
      'અક્ષર', 'મોટા', 'મોટું', 'મોટુ', 'વાંચ', 'ચશ્મા', 'ફોન્ટ', 'સાઇઝ', 'આંખ']
  };

  /**
   * Find the task the person wants.
   * @param {string} text
   * @returns {null|{task: 'pension'|'ride'|'font', score: number, confidence: number,
   *   fuzzy: boolean, words: string[]}} null if no task matched. score is 1 per exact
   *   keyword and 0.5 per misheard one. confidence is 0..1. words are the words that matched.
   */
  function matchIntent(text) {
    const toks = tokens(text);
    let best = null;
    let second = 0;
    for (const task of Object.keys(INTENTS)) {
      const r = scoreList(text, toks, INTENTS[task]);
      if (r.score > 0 && (!best || r.score > best.score)) {
        if (best) second = best.score;
        best = { task, score: r.score, fuzzy: r.fuzzy, words: r.words };
      } else if (r.score > second) second = r.score;
    }
    if (!best) return null;
    // More words agreeing means more sure. A close second task means less sure.
    let confidence = Math.min(1, 0.45 + 0.25 * best.score) - (second >= best.score ? 0.2 : second > 0 ? 0.1 : 0);
    confidence = Math.max(0.1, Math.round(confidence * 100) / 100);
    best.confidence = confidence;
    return best;
  }

  const COMMANDS = {
    stop: ['stop', 'ruko', 'ruk jao', 'ruk jaiye', 'bas', 'band karo', 'cancel', 'रुको', 'रुक जाओ', 'रुकिए', 'बस', 'बंद करो',
      'રોકો', 'અટકો', 'થોભો', 'બંધ કરો', 'ઊભા રહો'],
    back: ['back', 'go back', 'peeche', 'piche', 'wapas', 'wapis', 'पीछे', 'वापस', 'પાછળ', 'પાછા'],
    repeat: ['repeat', 'again', 'phir se', 'fir se', 'dobara', 'dubara', 'ek baar aur', 'kya bola', 'pardon', 'फिर से', 'दोबारा', 'क्या बोला', 'एक बार और',
      'ફરીથી', 'ફરી', 'ફરી બોલો'],
    slow: ['slow', 'slowly', 'dheere', 'dhire', 'aaram se', 'धीरे', 'आराम से', 'ધીમે', 'ધીરે'],
    where: ['where', 'kahan', 'kaha', 'kidhar', 'dikh nahi', 'dikh nahin', 'nahi dikh', 'cant see', 'cannot see', 'कहाँ', 'कहां', 'किधर', 'दिख नहीं', 'नहीं दिख',
      'ક્યાં', 'દેખાતું નથી', 'દેખાતુ નથી'],
    done: ['done', 'i did it', 'did it', 'ho gaya', 'ho gya', 'hogaya', 'kar diya', 'kar liya', 'हो गया', 'कर दिया', 'कर लिया', 'થઈ ગયું', 'થઇ ગયું', 'કરી દીધું']
  };

  /**
   * Find a command the person can say at any time.
   * @param {string} text
   * @returns {null|'stop'|'back'|'repeat'|'slow'|'where'|'done'}
   */
  function matchCommand(text) {
    for (const cmd of Object.keys(COMMANDS)) {
      if (hasAny(text, COMMANDS[cmd])) return cmd;
    }
    return null;
  }

  /**
   * Someone on a call asking for an OTP is the classic scam.
   * @param {string} text
   * @returns {boolean}
   */
  function isScam(text) {
    return hasAny(text, ['otp', 'ओटीपी', 'o t p']) &&
      hasAny(text, ['call', 'phone', 'fone', 'maang', 'mang', 'maangi', 'maang raha', 'ask', 'asking', 'asked',
        'share', 'bata', 'batao', 'bank', 'फोन', 'फ़ोन', 'कॉल', 'माँग', 'मांग', 'बता', 'बैंक']);
  }

  const NO = ['no', 'nope', 'nahin', 'nahi', 'nai', 'na', 'nhi', 'naa', 'nahi ji', 'mat karo', 'cancel karo', 'galat', 'wrong', 'mat', 'नहीं', 'नही', 'ना', 'गलत', 'मत',
    'ના', 'નહીં', 'નહિ', 'નથી', 'ખોટું', 'ખોટુ'];
  const YES = ['yes', 'yeah', 'yep', 'ya', 'haan', 'han', 'haa', 'ha', 'ji', 'theek', 'thik', 'sahi', 'ok', 'okay',
    'correct', 'right', 'bilkul', 'haanji', 'hanji', 'sure', 'achha', 'acha', 'chalega', 'go ahead', 'kar do', 'bhej do', 'book karo', 'confirm',
    'हाँ', 'हां', 'हा', 'जी', 'ठीक', 'सही', 'बिल्कुल', 'भेज दो', 'कर दो', 'ओके',
    'હા', 'હાં', 'હાજી', 'જી', 'બરાબર', 'સાચું', 'સાચુ', 'ઠીક', 'ઓકે'];

  /**
   * Read a yes or a no. "No" wins, so "sahi nahi hai" is a no.
   * Long vowels are fine: "haaan", "nahiii".
   * @param {string} text
   * @returns {'yes'|'no'|null}
   */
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
    'अस्सी': 80, 'नब्बे': 90,
    // "pehli tarikh" is the first day of the month.
    pehli: 1, pahli: 1, 'पहली': 1
  };
  const HUNDRED = new Set(['sau', 'so', 'hundred', 'सौ']);
  const THOUSAND = new Set(['hazaar', 'hazar', 'hajar', 'thousand', 'हज़ार', 'हजार']);

  /**
   * Turn words into a list of numbers. "sixty five" -> [65], "19 sau 60" -> [1900, 60],
   * "teen sau" -> [300], "do hazaar das" -> [2000, 10], "1st" -> ["1"].
   * Digit strings stay strings so phone numbers keep leading zeros.
   * @param {string[]} toks normalized words
   * @returns {Array<number|string>}
   */
  function numberList(toks) {
    const out = [];
    let lastWasTens = false;
    for (const raw of toks) {
      const w = raw.replace(/(st|nd|rd|th)$/, (m) => (/^\d+(st|nd|rd|th)$/.test(raw) ? '' : m));
      if (HUNDRED.has(w) || THOUSAND.has(w)) {
        if (out.length) out[out.length - 1] = Number(out[out.length - 1]) * (HUNDRED.has(w) ? 100 : 1000);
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

  // Hinglish words that are also number words: "likh do" is not a 2.
  const AMBIGUOUS_NUM = new Set(['do', 'so']);

  function spokenDigits(toks, skipAmbiguous) {
    const expanded = [];
    let mult = 1;
    for (const w of toks) {
      if (w === 'double' || w === 'डबल') { mult = 2; continue; }
      if (w === 'triple' || w === 'ट्रिपल') { mult = 3; continue; }
      if (skipAmbiguous && AMBIGUOUS_NUM.has(w)) continue;
      if (HUNDRED.has(w) || THOUSAND.has(w)) continue;
      const nums = numberList([w]);
      if (!nums.length) continue;
      const s = String(nums[0]);
      expanded.push(mult > 1 && s.length === 1 ? s.repeat(mult) : s);
      mult = 1;
    }
    return expanded.join('');
  }

  function classifyPhone(raw) {
    let d = raw;
    if (!d) return { ok: false, value: null, digits: '', reason: 'no_number' };
    if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
    else if (d.length === 13 && d.startsWith('091')) d = d.slice(3);
    else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
    if (d.length < 10) return { ok: false, value: null, digits: d, reason: 'too_short' };
    if (d.length > 10) return { ok: false, value: null, digits: d, reason: 'too_long' };
    if (!/^[6-9]/.test(d)) return { ok: false, value: null, digits: d, reason: 'bad_start' };
    return { ok: true, value: d, digits: d, reason: 'ok' };
  }

  /**
   * Check a spoken or typed Indian mobile number and say why it fails.
   * Rules: 10 digits, starts with 6, 7, 8 or 9. A +91, 91, 091 or 0 in front is removed.
   * Handles "double five", "triple nau", spoken digits in 3 languages and ०-९.
   * @param {string} text
   * @returns {{ok: boolean, value: string|null, digits: string,
   *   reason: 'ok'|'no_number'|'too_short'|'too_long'|'bad_start'}}
   */
  function checkPhone(text) {
    const toks = tokens(String(text || '').replace(/[-+()]/g, ' '));
    const first = classifyPhone(spokenDigits(toks, false));
    if (first.ok) return first;
    const second = classifyPhone(spokenDigits(toks, true));
    return second.ok ? second : first;
  }

  /**
   * 10 digit Indian mobile number, or null. See checkPhone() for the reason.
   * @param {string} text
   * @returns {string|null}
   */
  function extractPhone(text) {
    return checkPhone(text).value;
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

  function daysInMonth(month, year) {
    return new Date(Date.UTC(year, month, 0)).getUTCDate();
  }

  // Check a day, month and year. Returns { date } or { reason }.
  function buildDate(day, month, year, nowYear) {
    const maxYear = nowYear || new Date().getFullYear();
    if (!(month >= 1 && month <= 12 && day >= 1 && day <= 31)) return { reason: 'impossible_date' };
    if (day > daysInMonth(month, year)) return { reason: 'impossible_date' };
    if (year < 1900) return { reason: 'too_old' };
    if (year > maxYear) return { reason: 'future_date' };
    const dd = String(day).padStart(2, '0');
    const mm = String(month).padStart(2, '0');
    return { date: { day, month, year, display: `${dd}/${mm}/${year}`, iso: `${year}-${mm}-${dd}` } };
  }

  function makeDate(day, month, year, nowYear) {
    return buildDate(day, month, year, nowYear).date || null;
  }

  // A year from a list of numbers: [1900, 60] -> 1960, [19, 60] -> 1960, [60] -> 1960.
  function yearFrom(nums) {
    if (!nums.length) return null;
    if (nums[0] >= 1000) {
      return nums[0] % 100 === 0 && nums.length > 1 && nums[1] < 100 ? nums[0] + nums[1] : nums[0];
    }
    if ((nums[0] === 19 || nums[0] === 20) && nums.length > 1 && nums[1] < 100) return nums[0] * 100 + nums[1];
    if (nums.length === 1 && nums[0] < 100) return nums[0] > 30 ? 1900 + nums[0] : 2000 + nums[0];
    return null;
  }

  function parseYear(toks) {
    return yearFrom(numberList(toks).map(Number));
  }

  // Find day, month and year in the text, without checking them yet.
  function dateParts(text) {
    const s = asciiDigits(text);
    const m = s.match(/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{2,4})/);
    if (m) {
      let y = Number(m[3]);
      if (y < 100) y = y > 30 ? 1900 + y : 2000 + y;
      return { day: Number(m[1]), month: Number(m[2]), year: y };
    }
    const toks = tokens(s);
    const mi = toks.findIndex((w) => Object.prototype.hasOwnProperty.call(MONTHS, w));
    if (mi >= 0) {
      const before = numberList(toks.slice(0, mi)).map(Number);
      const day = before.length ? before[before.length - 1] : null;
      const year = parseYear(toks.slice(mi + 1));
      if (!day || !year) return null;
      return { day, month: MONTHS[toks[mi]], year };
    }
    // No month name: "das teen unnees sau saath" or "15 8 1956" (day, month, year).
    const nums = numberList(toks).map(Number);
    if (nums.length >= 3 && nums[0] >= 1 && nums[0] <= 31 && nums[1] >= 1 && nums[1] <= 12) {
      const year = yearFrom(nums.slice(2));
      if (year) return { day: nums[0], month: nums[1], year };
    }
    return null;
  }

  /**
   * A date of birth spoken or typed many ways, or null if there is none or it cannot exist.
   * "10 March 1960", "dus march unnees sau saath", "10/03/1960", "१० मार्च १९६०", "das teen 1960".
   * @param {string} text
   * @param {number} [nowYear] latest year allowed (default: this year)
   * @returns {null|{day: number, month: number, year: number, display: string, iso: string}}
   */
  function extractDate(text, nowYear) {
    const p = dateParts(text);
    return p ? makeDate(p.day, p.month, p.year, nowYear) : null;
  }

  function todayParts(today) {
    if (today && typeof today.getFullYear === 'function') {
      return { year: today.getFullYear(), month: today.getMonth() + 1, day: today.getDate() };
    }
    if (today && today.year) return today;
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
  }

  /**
   * Full age in years on a given day.
   * @param {{day: number, month: number, year: number}} dob
   * @param {Date|{day: number, month: number, year: number}} [today]
   * @returns {number}
   */
  function ageOn(dob, today) {
    const t = todayParts(today);
    const before = t.month < dob.month || (t.month === dob.month && t.day < dob.day);
    return t.year - dob.year - (before ? 1 : 0);
  }

  /**
   * Check a date of birth for the pension form and say why it fails.
   * @param {string} text
   * @param {{today?: Date|{day: number, month: number, year: number}, minAge?: number, maxAge?: number}} [opts]
   *   minAge defaults to 60 (old age pension). maxAge defaults to 120.
   * @returns {{ok: boolean, date: object|null, age: number|null,
   *   reason: 'ok'|'no_date'|'impossible_date'|'future_date'|'too_old'|'too_young'}}
   */
  function checkDob(text, opts) {
    const o = opts || {};
    const t = todayParts(o.today);
    const minAge = o.minAge === undefined ? 60 : o.minAge;
    const maxAge = o.maxAge === undefined ? 120 : o.maxAge;
    const p = dateParts(text);
    if (!p) return { ok: false, date: null, age: null, reason: 'no_date' };
    const built = buildDate(p.day, p.month, p.year, t.year);
    if (!built.date) return { ok: false, date: null, age: null, reason: built.reason };
    const age = ageOn(built.date, t);
    if (age < 0) return { ok: false, date: built.date, age: null, reason: 'future_date' };
    if (age > maxAge) return { ok: false, date: built.date, age, reason: 'too_old' };
    if (age < minAge) return { ok: false, date: built.date, age, reason: 'too_young' };
    return { ok: true, date: built.date, age, reason: 'ok' };
  }

  /**
   * Say a date out loud: "10 March 1960" or "10 मार्च 1960".
   * @param {{day: number, month: number, year: number}} d
   * @param {string} [lang] 'hi' for Hindi month names
   * @returns {string}
   */
  function spokenDate(d, lang) {
    const names = lang === 'hi' ? MONTH_NAMES.hi : MONTH_NAMES.en;
    return `${d.day} ${names[d.month]} ${d.year}`;
  }

  const NAME_PREFIX = [
    /^(haan|han|haanji|ok|okay|yes)\s+/i,
    /^(likhiye|likho|likh lijiye|likh do|write)\s+/i,
    /^(my name is|my name|name is|i am|im|this is)\s+/i,
    /^(mera naam|mera nam|mera name|naam|name)\s+/i,
    /^(मेरा नाम|नाम)\s+/
  ];
  const NAME_SUFFIX = /\s+(hai|hain|he|है|हैं)$/i;

  // Drop filler words from the start and end only. A name in the middle stays as said.
  function trimFillers(s) {
    const words = s.split(' ');
    while (words.length && FILLERS.has(words[0].toLowerCase())) words.shift();
    while (words.length && FILLERS.has(words[words.length - 1].toLowerCase())) words.pop();
    return words.join(' ');
  }

  /**
   * A person's name without "mera naam ... hai", "my name is", "ji", "please".
   * @param {string} text
   * @returns {string|null} Title Case for Latin script, as said for Devanagari. null if
   *   it has digits, is too short, or is longer than 5 words.
   */
  function extractName(text) {
    let s = String(text || '').replace(/[.,!?।]/g, ' ').replace(/['’]/g, '').replace(/\s+/g, ' ').trim();
    for (let pass = 0; pass < 2; pass++) {
      s = trimFillers(s);
      for (const r of NAME_PREFIX) s = s.replace(r, '');
    }
    s = s.replace(NAME_SUFFIX, '').trim();
    s = trimFillers(s).replace(NAME_SUFFIX, '').trim();
    if (s.length < 2 || s.split(' ').length > 5 || /\d/.test(s)) return null;
    return s.split(' ')
      .map((w) => (DEV.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
      .join(' ');
  }

  const CONTACTS = {
    rahul: ['rahul', 'beta', 'bete', 'son', 'राहुल', 'बेटा', 'बेटे', 'રાહુલ', 'દીકરો', 'દીકરા'],
    priya: ['priya', 'beti', 'daughter', 'प्रिया', 'बेटी', 'પ્રિયા', 'દીકરી'],
    sunita: ['sunita', 'didi', 'sister', 'सुनीता', 'दीदी', 'સુનીતા', 'દીદી', 'બહેન']
  };

  /**
   * Who the message is for: "beta ko message bhejo" gives 'rahul'.
   * @param {string} text
   * @returns {null|'rahul'|'priya'|'sunita'}
   */
  function extractContact(text) {
    for (const key of Object.keys(CONTACTS)) {
      if (hasAny(text, CONTACTS[key])) return key;
    }
    return null;
  }

  // Words people put before the message itself: "likho ki", "message bhejo ki", "write".
  const MSG_LEAD = /^(?:(?:haan|ok|okay|ji|ye|yeh|ki|that|please|write|likho|likhiye|likh do|bolo|boliye|message|msg|bhejo|send)\s+)*/i;

  /**
   * The message to send, cleaned up: no lead words, first letter capital, at most 140 letters.
   * Hindi and Gujarati text stays as it is.
   * @param {string} text
   * @returns {string} '' when nothing is left
   */
  function extractMessage(text) {
    let t = String(text || '').replace(/\s+/g, ' ').trim().replace(MSG_LEAD, '').trim();
    t = t.replace(/^["'“”‘’]+|["'“”‘’]+$/g, '').trim().slice(0, 140);
    if (!t || !/[\p{L}\p{N}]/u.test(t)) return '';
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  const PLACES = {
    station: ['station', 'railway', 'stesan', 'स्टेशन', 'रेलवे', 'સ્ટેશન', 'રેલવે'],
    mandir: ['mandir', 'temple', 'मंदिर', 'મંદિર'],
    market: ['market', 'bazaar', 'bazar', 'baazar', 'बाजार', 'बाज़ार', 'मार्केट', 'બજાર', 'માર્કેટ'],
    hospital: ['hospital', 'aspatal', 'haspatal', 'अस्पताल', 'हॉस्पिटल', 'હોસ્પિટલ', 'દવાખાન']
  };

  /**
   * Where the person wants to go. Misheard words count too ("stashan", "haspitaal").
   * @param {string} text
   * @returns {null|'station'|'mandir'|'market'|'hospital'}
   */
  function extractPlace(text) {
    for (const key of Object.keys(PLACES)) {
      if (hasAny(text, PLACES[key])) return key;
    }
    const toks = tokens(text);
    for (const key of Object.keys(PLACES)) {
      if (PLACES[key].some((k) => toks.some((t) => fuzzyWord(t, k)))) return key;
    }
    return null;
  }

  /**
   * Map a 0..1 speech confidence to a level. null means the engine gave none, so trust it.
   * @param {number|null|undefined} conf
   * @returns {'high'|'low'|'verylow'}
   */
  function confidenceLevel(conf) {
    if (conf === null || conf === undefined || Number.isNaN(conf)) return 'high';
    if (conf < 0.3) return 'verylow';
    if (conf < 0.55) return 'low';
    return 'high';
  }

  // Short, kind words the UI can say when an answer is not accepted. {age} is filled in.
  const REASONS = {
    no_number: {
      en: 'I did not hear a number. Please say it again.',
      hinglish: 'Number sunai nahin diya. Phir se boliye.',
      hi: 'नंबर सुनाई नहीं दिया। फिर से बोलिए।'
    },
    too_short: {
      en: 'That number is too short. A mobile number has 10 digits.',
      hinglish: 'Ye number chhota hai. Mobile number mein 10 ank hote hain.',
      hi: 'यह नंबर छोटा है। मोबाइल नंबर में 10 अंक होते हैं।'
    },
    too_long: {
      en: 'That number is too long. A mobile number has 10 digits.',
      hinglish: 'Ye number lamba hai. Mobile number mein 10 ank hote hain.',
      hi: 'यह नंबर लंबा है। मोबाइल नंबर में 10 अंक होते हैं।'
    },
    bad_start: {
      en: 'A mobile number starts with 6, 7, 8 or 9.',
      hinglish: 'Mobile number 6, 7, 8 ya 9 se shuru hota hai.',
      hi: 'मोबाइल नंबर 6, 7, 8 या 9 से शुरू होता है।'
    },
    no_date: {
      en: 'Please say the day, month and year. Like 10 March 1960.',
      hinglish: 'Din, mahina aur saal boliye. Jaise das March unnees sau saath.',
      hi: 'दिन, महीना और साल बोलिए। जैसे दस मार्च उन्नीस सौ साठ।'
    },
    impossible_date: {
      en: 'That date does not exist. Please say it again.',
      hinglish: 'Ye tareekh sahi nahin hai. Phir se boliye.',
      hi: 'यह तारीख सही नहीं है। फिर से बोलिए।'
    },
    future_date: {
      en: 'That date is in the future. Please say your date of birth.',
      hinglish: 'Ye tareekh aage ki hai. Apni janam tareekh boliye.',
      hi: 'यह तारीख आगे की है। अपनी जन्म तारीख बोलिए।'
    },
    too_old: {
      en: 'That year looks too old. Please say it again.',
      hinglish: 'Ye saal bahut purana lag raha hai. Phir se boliye.',
      hi: 'यह साल बहुत पुराना लग रहा है। फिर से बोलिए।'
    },
    too_young: {
      en: 'This makes you {age}. Old age pension starts at 60.',
      hinglish: 'Is hisaab se aapki umar {age} hai. Pension 60 saal se milti hai.',
      hi: 'इस हिसाब से आपकी उम्र {age} है। पेंशन 60 साल से मिलती है।'
    }
  };

  /**
   * Simple words for a reason code from checkPhone() or checkDob().
   * @param {string} reason e.g. 'too_short', 'too_young'
   * @param {'en'|'hinglish'|'hi'} [lang]
   * @param {{age?: number}} [vars]
   * @returns {string} empty string for 'ok' or an unknown code
   */
  function reasonText(reason, lang, vars) {
    const r = REASONS[reason];
    if (!r) return '';
    const text = r[lang] || r.en;
    return text.replace('{age}', vars && vars.age !== undefined ? String(vars.age) : '');
  }

  const api = {
    normalize, tokens, hasAny, detectLang, matchIntent, matchCommand, isScam, yesNo,
    extractPhone, extractDate, spokenDate, extractName, extractPlace, extractContact, extractMessage, confidenceLevel, numberList,
    checkPhone, checkDob, ageOn, reasonText, REASONS, stripFillers, squash, editDistance, soundKey, fuzzyWord
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MomParse = api;
})(typeof self !== 'undefined' ? self : this);
