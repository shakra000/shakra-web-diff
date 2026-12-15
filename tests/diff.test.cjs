/* node tests/diff.test.cjs */
const assert = require('node:assert/strict');
const diff = require('../docs/diff.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('ok  ' + name);
}

function texts(result) {
  return result.rows.map(row => row.type + ':' + row.text);
}

test('identical text has no changes', () => {
  const result = diff.diffTexts('one\ntwo', 'one\ntwo');
  assert.deepEqual(result.stats, { added: 0, removed: 0, changed: 0, same: 2, oldLines: 2, newLines: 2 });
  assert.deepEqual(texts(result), ['same:one', 'same:two']);
});

test('an added line at the end', () => {
  const result = diff.diffTexts('one\ntwo', 'one\ntwo\nthree');
  assert.equal(result.stats.added, 1);
  assert.equal(result.stats.removed, 0);
  assert.deepEqual(texts(result), ['same:one', 'same:two', 'add:three']);
});

test('a removed line', () => {
  const result = diff.diffTexts('one\ntwo\nthree', 'one\nthree');
  assert.equal(result.stats.removed, 1);
  assert.deepEqual(texts(result), ['same:one', 'del:two', 'same:three']);
});

test('a rewritten line counts as changed, not added and removed', () => {
  const result = diff.diffTexts('the quick brown fox', 'the quick red fox');
  assert.deepEqual(
    { added: result.stats.added, removed: result.stats.removed, changed: result.stats.changed },
    { added: 0, removed: 0, changed: 1 }
  );
  assert.equal(result.rows[0].type, 'del');
  assert.equal(result.rows[1].type, 'add');
  assert.equal(result.rows[0].paired, true);
});

test('one removed and two added lines: one changed, one added', () => {
  const result = diff.diffTexts('a\nb\nc', 'a\nB\nc\nd');
  assert.equal(result.stats.changed, 1);
  assert.equal(result.stats.added, 1);
  assert.equal(result.stats.removed, 0);
});

test('line numbers point at the right lines', () => {
  const result = diff.diffTexts('one\ntwo\nthree', 'one\nthree');
  const removed = result.rows.find(row => row.type === 'del');
  assert.equal(removed.aNo, 2);
  const last = result.rows[result.rows.length - 1];
  assert.equal(last.aNo, 3);
  assert.equal(last.bNo, 2);
});

test('word level detail on a changed line', () => {
  const result = diff.diffTexts('the quick fox', 'the slow fox');
  const removed = result.rows[0].words.map(part => part.type + ':' + part.text);
  const added = result.rows[1].words.map(part => part.type + ':' + part.text);
  assert.deepEqual(removed, ['same:the ', 'del:quick', 'same: fox']);
  assert.deepEqual(added, ['same:the ', 'add:slow', 'same: fox']);
});

test('ignore case hides case only changes', () => {
  assert.equal(diff.diffTexts('Hello There', 'hello there').stats.changed, 1);
  assert.equal(diff.diffTexts('Hello There', 'hello there', { ignoreCase: true }).rows.every(r => r.type === 'same'), true);
});

test('ignore whitespace hides spacing only changes', () => {
  const strict = diff.diffTexts('a  b', 'a b');
  assert.equal(strict.stats.changed, 1);
  const loose = diff.diffTexts('a  b', 'a b', { ignoreWhitespace: true });
  assert.equal(loose.rows.every(row => row.type === 'same'), true);
});

test('windows line endings and a trailing newline do not count as changes', () => {
  const result = diff.diffTexts('one\r\ntwo\r\n', 'one\ntwo');
  assert.equal(result.stats.added + result.stats.removed + result.stats.changed, 0);
});

test('arabic lines work', () => {
  const result = diff.diffTexts('مرحبا بالعالم\nسطر ثاني', 'مرحبا بالعالم\nسطر جديد');
  assert.equal(result.stats.changed, 1);
  assert.equal(result.rows[0].text, 'مرحبا بالعالم');
});

test('empty on both sides', () => {
  const result = diff.diffTexts('', '');
  assert.deepEqual(result.rows, []);
  assert.equal(result.stats.oldLines, 0);
});

test('everything added when the left side is empty', () => {
  const result = diff.diffTexts('', 'a\nb');
  assert.equal(result.stats.added, 2);
  assert.equal(result.stats.same, 0);
});

test('too much text is refused with a clear message', () => {
  const big = new Array(diff.MAX_LINES + 2).join('x\n');
  assert.throws(() => diff.diffTexts(big, 'x'), /under 3000 lines/);
});

test('whitespace inside a changed line is kept in the word view', () => {
  const result = diff.diffTexts('a  b  c', 'a  B  c');
  const text = result.rows[1].words.map(part => part.text).join('');
  assert.equal(text, 'a  B  c');
});

console.log('\n' + passed + ' tests passed');
