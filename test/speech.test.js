const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../public/js/tasks.js');

test('Hindi numbers are said the Indian way', () => {
  assert.equal(T.hindiNumber(0), 'शून्य');
  assert.equal(T.hindiNumber(10), 'दस');
  assert.equal(T.hindiNumber(45), 'पैंतालीस');
  assert.equal(T.hindiNumber(180), 'एक सौ अस्सी');
  assert.equal(T.hindiNumber(1500), 'पंद्रह सौ');
  assert.equal(T.hindiNumber(1960), 'उन्नीस सौ साठ');
  assert.equal(T.hindiNumber(2005), 'दो हज़ार पाँच');
  assert.equal(T.hindiNumber(125000), 'एक लाख पच्चीस हज़ार');
});

test('phone numbers are read digit by digit in two groups', () => {
  assert.equal(T.phoneSpeech('9876543210', false), '9 8 7 6 5, 4 3 2 1 0');
  assert.equal(T.phoneSpeech('9 8 7 6 5 4 3 2 1 0', true), 'नौ आठ सात छह पाँच, चार तीन दो एक शून्य');
});

test('Hinglish is spoken in Devanagari, captions stay the same', () => {
  const caption = T.phrase('readback_dob', 'hinglish', { v: '10 March 1960' });
  assert.equal(caption, 'Janam tithi: 10 March 1960. Sahi hai?');
  assert.equal(T.speechText(caption, 'hinglish'), 'जन्म तिथि: दस मार्च उन्नीस सौ साठ। सही है?');
  assert.equal(
    T.speechText(T.phrase('money_confirm', 'hinglish', { amount: 1500 }), 'hinglish'),
    'किराया पंद्रह सौ रुपये है, राइड नाउ को। क्या आप पक्का बुक करना चाहते हैं?'
  );
  assert.equal(T.speechText('Step 3 of 8.', 'hinglish'), 'स्टेप तीन, कुल आठ।');
  assert.equal(T.speechText('Sun rahi hoon...', 'hinglish'), 'सुन रही हूँ...');
});

test('button names in quotes and unknown names stay as they are', () => {
  assert.equal(T.speechText("Us par 'Apply for Pension' likha hai.", 'hinglish'), 'उस पर Apply for Pension लिखा है।');
  assert.equal(T.speechText('Naam: Kamla Patel. Sahi hai?', 'hinglish'), 'नाम: Kamla Patel। सही है?');
});

test('Hindi gets number words and Hindi letters for OTP and SMS', () => {
  assert.equal(
    T.speechText('ऊपर SMS में 4 अंकों का कोड आया है।', 'hi'),
    'ऊपर एसएमएस में चार अंकों का कोड आया है।'
  );
});

test('English only changes phone numbers', () => {
  assert.equal(T.speechText('Number: 9876543210. Is that right?', 'en'), 'Number: 9 8 7 6 5, 4 3 2 1 0. Is that right?');
  assert.equal(T.speechText('Step 2 of 8. Tell me your full name.', 'en'), 'Step 2 of 8. Tell me your full name.');
  assert.equal(T.speechText('', 'hi'), '');
});

test('every Hinglish word MAAai says has a Devanagari spelling', () => {
  const missing = new Set();
  const check = (s) => s.replace(/'[^']*'/g, '').replace(/\{\w+\}/g, '').split(/[^A-Za-z]+/)
    .forEach((w) => { if (w && T.HINGLISH[w.toLowerCase()] === undefined) missing.add(w); });
  const walk = (o) => {
    if (typeof o === 'function') return walk(o({ place: 'station' }));
    if (!o || typeof o !== 'object') return;
    if (typeof o.hinglish === 'string') check(o.hinglish);
    Object.values(o).forEach(walk);
  };
  walk(T.PHRASES); walk(T.TASKS); walk(T.PLACE_SPOKEN);
  assert.deepEqual([...missing], []);
});
