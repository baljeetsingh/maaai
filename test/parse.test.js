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
