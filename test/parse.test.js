const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../public/js/parse.js');

test('detects language from script and Hinglish words', () => {
  assert.equal(P.detectLang('मुझे पेंशन का फॉर्म भरना है'), 'hi');
  assert.equal(P.detectLang('Mujhe station ke liye gaadi book karni hai'), 'hinglish');
  assert.equal(P.detectLang('Make the letters bigger'), 'en');
});

test('matches the three tasks in all languages', () => {
  assert.equal(P.matchIntent('Mujhe station ke liye gaadi book karni hai').task, 'ride');
  assert.equal(P.matchIntent('मुझे पेंशन का फॉर्म भरना है').task, 'pension');
  assert.equal(P.matchIntent('Make the letters bigger').task, 'font');
  assert.equal(P.matchIntent('akshar bade karne hain').task, 'font');
  assert.equal(P.matchIntent('blah blah something'), null);
});

test('commands, yes and no', () => {
  assert.equal(P.matchCommand('ruko'), 'stop');
  assert.equal(P.matchCommand('phir se bolo'), 'repeat');
  assert.equal(P.matchCommand('kahan hai'), 'where');
  assert.equal(P.matchCommand('पीछे जाना है'), 'back');
  assert.equal(P.yesNo('haan ji'), 'yes');
  assert.equal(P.yesNo('sahi nahi hai'), 'no');
  assert.equal(P.yesNo('हाँ'), 'yes');
  assert.equal(P.yesNo('what'), null);
});

test('OTP scam phrase', () => {
  assert.equal(P.isScam('someone on the phone is asking for my OTP'), true);
  assert.equal(P.isScam('bank wale OTP maang rahe hain'), true);
  assert.equal(P.isScam('type the otp'), false);
});

test('phone numbers spoken many ways', () => {
  assert.equal(P.extractPhone('98765 43210'), '9876543210');
  assert.equal(P.extractPhone('+91 98765 43210'), '9876543210');
  assert.equal(P.extractPhone('nine eight seven six five four three two one zero'), '9876543210');
  assert.equal(P.extractPhone('nau aath saat chhe paanch chaar teen do ek shunya'), '9876543210');
  assert.equal(P.extractPhone('nine double eight seven six five four three two one'), '9887654321');
  assert.equal(P.extractPhone('९८७६५४३२१०'), '9876543210');
  assert.equal(P.extractPhone('12345'), null);
});

test('dates spoken many ways', () => {
  assert.equal(P.extractDate('10 March 1960', 2026).display, '10/03/1960');
  assert.equal(P.extractDate('dus march unnees sau saath', 2026).display, '10/03/1960');
  assert.equal(P.extractDate('10 मार्च 1960', 2026).display, '10/03/1960');
  assert.equal(P.extractDate('दस मार्च उन्नीस सौ साठ', 2026).display, '10/03/1960');
  assert.equal(P.extractDate('5th of June nineteen fifty five', 2026).display, '05/06/1955');
  assert.equal(P.extractDate('10/03/1960', 2026).display, '10/03/1960');
  assert.equal(P.extractDate('march', 2026), null);
  assert.equal(P.spokenDate(P.extractDate('10/03/1960', 2026), 'hi'), '10 मार्च 1960');
});

test('names without the filler words', () => {
  assert.equal(P.extractName('Mera naam Kamla Patel hai'), 'Kamla Patel');
  assert.equal(P.extractName('my name is ramesh kumar'), 'Ramesh Kumar');
  assert.equal(P.extractName('मेरा नाम कमला पटेल है'), 'कमला पटेल');
  assert.equal(P.extractName('123'), null);
});

test('places and confidence levels', () => {
  assert.equal(P.extractPlace('station ke liye gaadi'), 'station');
  assert.equal(P.extractPlace('मंदिर जाना है'), 'mandir');
  assert.equal(P.confidenceLevel(0.9), 'high');
  assert.equal(P.confidenceLevel(0.4), 'low');
  assert.equal(P.confidenceLevel(0.1), 'verylow');
  assert.equal(P.confidenceLevel(null), 'high');
});

test('lines from the demo video script', () => {
  assert.equal(P.extractDate('Pandrah August, unnees sau chhappan', 2026).display, '15/08/1956');
  assert.equal(P.extractPhone('Nau aath saat chhe paanch, chaar teen do ek shunya'), '9876543210');
  assert.equal(P.extractPhone('nau aath saat chhah paanch chaar teen do ek shoonya'), '9876543210');
  assert.equal(P.matchIntent('Mandir jaane ke liye gaadi book karni hai').task, 'ride');
  assert.equal(P.extractPlace('Mandir jaane ke liye gaadi book karni hai'), 'mandir');
  assert.equal(P.matchIntent('Woh... matlab... woh wala...'), null);
  assert.equal(P.yesNo('Haan, bhej do.'), 'yes');
  assert.equal(P.yesNo('Haan, book karo.'), 'yes');
});

/* ---------- Smarter understanding: one case per test so failures are easy to read ---------- */

const TODAY = { year: 2026, month: 11, day: 30 };
const cases = (name, list, fn) => list.forEach(([input, want]) => test(`${name}: ${JSON.stringify(input)}`, () => fn(input, want)));

// Misheard task words still find the right task.
cases('misheard task word', [
  ['mujhe pinshan chahiye', 'pension'],
  ['pensoin ka form', 'pension'],
  ['stashan jana hai', 'ride'],
  ['hospitel le chalo', 'ride'],
  ['markit tak jana hai', 'ride']
], (text, task) => {
  const r = P.matchIntent(text);
  assert.equal(r.task, task);
});

test('misheard words are marked fuzzy and less sure than exact ones', () => {
  const fuzzy = P.matchIntent('mujhe pinshan chahiye');
  const exact = P.matchIntent('mujhe pension chahiye');
  assert.equal(fuzzy.fuzzy, true);
  assert.equal(exact.fuzzy, false);
  assert.ok(fuzzy.confidence < exact.confidence);
});

// Fuzzy matching must not invent a task from ordinary words.
cases('no task from ordinary words', [
  'apple khana hai',
  'is it better now',
  'Woh... matlab... woh wala...',
  'zara please bhaiya'
], (text) => assert.equal(P.matchIntent(text), null));

// More ways people really ask.
cases('task synonym', [
  ['budhape ki pension chahiye', 'pension'],
  ['वृद्धावस्था योजना', 'pension'],
  ['senior citizen scheme mein apply karna hai', 'pension'],
  ['rickshaw bulao', 'ride'],
  ['mujhe airport chhod do', 'ride'],
  ['चश्मा के बिना पढ़ नहीं पाती', 'font'],
  ['please make the text larger', 'font'],
  ['likhai badi karo zara', 'font']
], (text, task) => assert.equal(P.matchIntent(text).task, task));

test('the matched words are returned so the UI can show what it understood', () => {
  assert.deepEqual(P.matchIntent('station ke liye gaadi').words.sort(), ['gaadi', 'station']);
});

// Long vowels and Hinglish spellings for yes and no.
cases('yes or no said many ways', [
  ['haaan', 'yes'],
  ['haanji', 'yes'],
  ['ji bilkul', 'yes'],
  ['nahiii', 'no'],
  ['nai ji', 'no'],
  ['nhi', 'no'],
  ['please', null]
], (text, want) => assert.equal(P.yesNo(text), want));

cases('more command phrasings', [
  ['ek baar aur boliye', 'repeat'],
  ['dubara', 'repeat'],
  ['hogaya', 'done'],
  ['button nahi dikh raha', 'where'],
  ['wapis jao', 'back']
], (text, want) => assert.equal(P.matchCommand(text), want));

test('stripFillers drops polite words only', () => {
  assert.equal(P.stripFillers('Bhaiya zara please station chalo ji'), 'station chalo');
  assert.equal(P.stripFillers('जी ज़रा मंदिर चलो'), 'मंदिर चलो');
});

cases('names without polite words', [
  ['ji mera naam Kamla Patel hai', 'Kamla Patel'],
  ['haan ji, my name is ramesh', 'Ramesh'],
  ['zara likhiye Sunita Devi please', 'Sunita Devi'],
  ['जी मेरा नाम कमला है', 'कमला']
], (text, want) => assert.equal(P.extractName(text), want));

cases('misheard place', [
  ['stashan', 'station'],
  ['haspitaal jana hai', 'hospital'],
  ['mandar le chalo', 'mandir']
], (text, want) => assert.equal(P.extractPlace(text), want));

// Numbers said the Indian way.
cases('number words', [
  [['teen', 'sau'], [300]],
  [['do', 'hazaar', 'das'], [2000, 10]],
  [['1st'], ['1']],
  [['pehli'], [1]]
], (toks, want) => assert.deepEqual(P.numberList(toks), want));

cases('phone number accepted', [
  ['double nau aath saat chhe paanch chaar teen do ek', '9987654321'],
  ['nau triple aath saat chhe paanch chaar teen do', '9888765432'],
  ['0 98765 43210', '9876543210'],
  ['091 98765 43210', '9876543210'],
  ['plus nine one nine eight seven six five four three two one zero', '9876543210'],
  ['मेरा नंबर ९८७६५ ४३२१० है', '9876543210'],
  ['98765 43210 likh do', '9876543210']
], (text, want) => {
  const r = P.checkPhone(text);
  assert.equal(r.ok, true);
  assert.equal(r.reason, 'ok');
  assert.equal(r.value, want);
  assert.equal(P.extractPhone(text), want);
});

cases('phone number refused with a reason', [
  ['98765', 'too_short'],
  ['987654321012', 'too_long'],
  ['5876543210', 'bad_start'],
  ['0123456789', 'bad_start'],
  ['koi number nahi', 'no_number']
], (text, reason) => {
  const r = P.checkPhone(text);
  assert.equal(r.ok, false);
  assert.equal(r.reason, reason);
  assert.equal(P.extractPhone(text), null);
});

// Dates of birth, with reasons the UI can explain.
cases('date of birth accepted', [
  ['das tarikh march unnees sau saath', '10/03/1960'],
  ['pehli january 1950', '01/01/1950'],
  ['das teen unnees sau saath', '10/03/1960'],
  ['15 8 1956', '15/08/1956'],
  ['१५/०८/१९५६', '15/08/1956'],
  ['29 Feb 1960', '29/02/1960'],
  ['1st of March nineteen sixty', '01/03/1960']
], (text, want) => {
  const r = P.checkDob(text, { today: TODAY });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.date.display, want);
});

cases('date of birth refused with a reason', [
  ['31 February 1960', 'impossible_date'],
  ['30 फरवरी 1960', 'impossible_date'],
  ['29 Feb 1961', 'impossible_date'],
  ['31 April 1955', 'impossible_date'],
  ['10 March 2030', 'future_date'],
  ['10 March 1850', 'too_old'],
  ['10 March 1990', 'too_young'],
  ['march', 'no_date']
], (text, reason) => {
  const r = P.checkDob(text, { today: TODAY });
  assert.equal(r.ok, false);
  assert.equal(r.reason, reason);
});

test('age counts the birthday, not just the year', () => {
  assert.equal(P.checkDob('30 November 1966', { today: TODAY }).ok, true);
  const r = P.checkDob('1 December 1966', { today: TODAY });
  assert.equal(r.reason, 'too_young');
  assert.equal(r.age, 59);
});

test('minAge can be changed for other forms', () => {
  assert.equal(P.checkDob('10 March 1990', { today: TODAY, minAge: 18 }).ok, true);
});

test('extractDate keeps its old shape and now rejects dates that cannot exist', () => {
  assert.equal(P.extractDate('31 February 1960', 2026), null);
  assert.deepEqual(P.extractDate('10 March 1960', 2026), { day: 10, month: 3, year: 1960, display: '10/03/1960', iso: '1960-03-10' });
});

test('reasonText gives simple words in each language', () => {
  assert.match(P.reasonText('too_short', 'en'), /10 digits/);
  assert.match(P.reasonText('bad_start', 'hinglish'), /6, 7, 8 ya 9/);
  assert.match(P.reasonText('too_young', 'hi', { age: 36 }), /36/);
  assert.equal(P.reasonText('ok', 'en'), '');
  for (const code of Object.keys(P.REASONS)) {
    for (const lang of ['en', 'hinglish', 'hi']) assert.ok(P.REASONS[code][lang], code + ' ' + lang);
  }
});

test('helpers: edit distance and sound key', () => {
  assert.equal(P.editDistance('pension', 'pensoin'), 1);
  assert.equal(P.editDistance('kitten', 'sitting'), 3);
  assert.equal(P.soundKey('pinshan'), P.soundKey('pension'));
  assert.equal(P.soundKey('stashan'), P.soundKey('station'));
  assert.equal(P.fuzzyWord('na', 'nai'), false);
});

test('Gujarati: yes, no and the language', () => {
  assert.equal(P.yesNo('હા'), 'yes');
  assert.equal(P.yesNo('હા, બરાબર'), 'yes');
  assert.equal(P.yesNo('ના'), 'no');
  assert.equal(P.yesNo('સાચું નથી'), 'no');
  // "ના" inside "નામ" (name) is not a no.
  assert.equal(P.yesNo('મારું નામ કમલા છે'), null);
  assert.equal(P.detectLang('મારે સ્ટેશન જવું છે'), 'gu');
  assert.equal(P.detectLang('मुझे स्टेशन जाना है'), 'hi');
});

test('Gujarati: commands, tasks, places and digits', () => {
  assert.equal(P.matchCommand('ક્યાં છે'), 'where');
  assert.equal(P.matchCommand('ફરીથી બોલો'), 'repeat');
  assert.equal(P.matchCommand('ધીમે બોલો'), 'slow');
  assert.equal(P.matchCommand('રોકો'), 'stop');
  assert.equal(P.matchCommand('અટકો'), 'stop');
  assert.equal(P.matchCommand('થઈ ગયું'), 'done');
  assert.equal(P.matchIntent('મારે પેન્શન ફોર્મ ભરવું છે').task, 'pension');
  assert.equal(P.matchIntent('મારે સ્ટેશન જવું છે').task, 'ride');
  assert.equal(P.matchIntent('અક્ષર મોટા કરો').task, 'font');
  assert.equal(P.extractPlace('મંદિર જવું છે'), 'mandir');
  assert.equal(P.extractPhone('૯૮૭૬૫ ૪૩૨૧૦'), '9876543210');
});

test('chat: the task and who it is for, in every language', () => {
  assert.equal(P.matchIntent('Beta ko message bhejo').task, 'chat');
  assert.equal(P.matchIntent('Send a message to my son').task, 'chat');
  assert.equal(P.matchIntent('मेरे बेटे को मैसेज भेजो').task, 'chat');
  assert.equal(P.matchIntent('દીકરાને મેસેજ મોકલો').task, 'chat');
  assert.equal(P.extractContact('beta ko message bhejo'), 'rahul');
  assert.equal(P.extractContact('Priya ko batana hai'), 'priya');
  assert.equal(P.extractContact('દીકરીને મેસેજ'), 'priya');
  assert.equal(P.extractContact('message bhejna hai'), null);
  // The other tasks still win their own words.
  assert.equal(P.matchIntent('Mujhe pension ka form bharna hai').task, 'pension');
  assert.equal(P.matchIntent('Station ke liye gaadi book karni hai').task, 'ride');
  assert.equal(P.matchIntent('Make the letters bigger').task, 'font');
});

test('chat: the message is cleaned, not changed', () => {
  assert.equal(P.extractMessage('main theek hoon'), 'Main theek hoon');
  assert.equal(P.extractMessage('likho ki main theek hoon, khana kha liya'), 'Main theek hoon, khana kha liya');
  assert.equal(P.extractMessage('haan ok write I am fine'), 'I am fine');
  assert.equal(P.extractMessage('મજામાં છું'), 'મજામાં છું');
  assert.equal(P.extractMessage('मैं ठीक हूँ'), 'मैं ठीक हूँ');
  assert.equal(P.extractMessage('  ?! '), '');
  assert.equal(P.extractMessage('a'.repeat(200)).length, 140);
});
