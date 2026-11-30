const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../public/js/a11y.js');

const raw = [
  { id: 'btn-apply', role: 'button', label: 'Apply for Pension', clickable: true, editable: false, sensitive: false, bounds: [16, 200, 340, 56], visible: true },
  { id: 'btn-status', role: 'button', label: 'Check Status', clickable: true, editable: false, sensitive: false, bounds: [16, 270, 340, 48], visible: true },
  { id: 'in-otp', role: 'password', label: 'OTP', clickable: true, editable: true, sensitive: true, value: '4821', bounds: [16, 120, 340, 50], visible: true },
  { id: 'in-name', role: 'textbox', label: 'Full name', clickable: true, editable: true, sensitive: false, value: 'Kamla Patel', bounds: [16, 60, 340, 50], visible: true },
  { id: 'off-screen', role: 'button', label: 'Hidden', clickable: true, editable: false, sensitive: false, bounds: [0, 900, 100, 40], visible: false },
  { id: 'zero', role: 'button', label: 'Zero', clickable: true, editable: false, sensitive: false, bounds: [0, 0, 0, 0], visible: true }
];

test('prune keeps visible nodes with size', () => {
  const nodes = A.prune(raw);
  assert.deepEqual(nodes.map((n) => n.id), ['btn-apply', 'btn-status', 'in-otp', 'in-name']);
});

test('prune never keeps a secret value', () => {
  const otp = A.prune(raw).find((n) => n.id === 'in-otp');
  assert.equal(otp.value, '[hidden]');
  assert.equal(otp.sensitive, true);
  assert.ok(!JSON.stringify(A.prune(raw)).includes('4821'));
  assert.equal(A.prune(raw).find((n) => n.id === 'in-name').value, 'Kamla Patel');
});

test('prune caps the node count', () => {
  const many = Array.from({ length: 120 }, (_, i) => ({ ...raw[0], id: 'b' + i }));
  assert.equal(A.prune(many).length, 80);
  assert.equal(A.prune(many, 10).length, 10);
});

test('findByLabel matches the way a person describes a button', () => {
  const nodes = A.prune(raw);
  assert.equal(A.findByLabel(nodes, 'Apply for Pension').id, 'btn-apply');
  assert.equal(A.findByLabel(nodes, 'apply').id, 'btn-apply');
  assert.equal(A.findByLabel(nodes, 'status check').id, 'btn-status');
  assert.equal(A.findByLabel(nodes, 'nothing like this'), null);
});

test('model input wraps the tree with the goal', () => {
  const input = A.toModelInput({ goal: 'pension form', language: 'hinglish', nodes: A.prune(raw) });
  assert.equal(input.user_goal, 'pension form');
  assert.equal(input.screen_nodes.length, 4);
});

test('labels drop emoji like an Android content description', () => {
  assert.equal(A.cleanLabel('🏛️ Pension Seva'), 'Pension Seva');
  assert.equal(A.cleanLabel('  ☀️  Display '), 'Display');
  assert.equal(A.cleanLabel('Apply for Pension'), 'Apply for Pension');
});

/* ---------- robustness ---------- */

// A tiny stand-in for a DOM element, enough for isHidden().
function el(attrs, parent, extra) {
  return Object.assign({ parentElement: parent || null, getAttribute: (k) => (k in attrs ? attrs[k] : null) }, extra);
}

test('isHidden skips aria-hidden, hidden and inert, on the node or a parent', () => {
  const noStyle = () => null;
  const page = el({});
  assert.equal(A.isHidden(el({}, page), noStyle), false);
  assert.equal(A.isHidden(el({ 'aria-hidden': 'true' }, page), noStyle), true);
  assert.equal(A.isHidden(el({ 'aria-hidden': 'false' }, page), noStyle), false);
  assert.equal(A.isHidden(el({}, el({}, null, { hidden: true })), noStyle), true);
  assert.equal(A.isHidden(el({}, el({ inert: '' })), noStyle), true);
});

test('isHidden reads display none and visibility hidden', () => {
  const box = el({});
  const styles = new Map([[box, { display: 'none' }]]);
  assert.equal(A.isHidden(el({}, box), (n) => styles.get(n) || null), true);
  styles.set(box, { visibility: 'hidden' });
  assert.equal(A.isHidden(box, (n) => styles.get(n) || null), true);
  styles.set(box, { display: 'block', visibility: 'visible' });
  assert.equal(A.isHidden(box, (n) => styles.get(n) || null), false);
});

test('prune drops nodes marked hidden, repeated ids and broken bounds', () => {
  const extra = [
    { ...raw[0] },
    { ...raw[1], id: 'gone', hidden: true },
    { ...raw[1], id: 'nobounds', bounds: undefined },
    null
  ];
  const ids = A.prune(raw.concat(extra)).map((n) => n.id);
  assert.deepEqual(ids, ['btn-apply', 'btn-status', 'in-otp', 'in-name']);
});

test('prune can sort in reading order, top to bottom then left to right', () => {
  const ids = A.prune(raw, { order: 'reading' }).map((n) => n.id);
  assert.deepEqual(ids, ['in-name', 'in-otp', 'btn-apply', 'btn-status']);
  const row = [
    { ...raw[0], id: 'right', bounds: [200, 10, 50, 50] },
    { ...raw[0], id: 'left', bounds: [10, 10, 50, 50] },
    { ...raw[0], id: 'left-twin', bounds: [10, 10, 50, 50] }
  ];
  assert.deepEqual(A.prune(row, { order: 'reading' }).map((n) => n.id), ['left', 'left-twin', 'right']);
});

test('prune options object still caps the count', () => {
  const many = Array.from({ length: 30 }, (_, i) => ({ ...raw[0], id: 'b' + i }));
  assert.equal(A.prune(many, { max: 5 }).length, 5);
});

test('findByLabel prefers a clickable node, then the closest label, on a tie', () => {
  const nodes = [
    { id: 'title', role: 'text', label: 'Pension Seva home', clickable: false },
    { id: 'open', role: 'button', label: 'Pension Seva', clickable: true },
    { id: 'long', role: 'button', label: 'Pension Seva help and support', clickable: true }
  ];
  assert.equal(A.findByLabel(nodes, 'pension').id, 'open');
  assert.equal(A.findByLabel(nodes, ''), null);
  assert.equal(A.findByLabel(null, 'pension'), null);
});
