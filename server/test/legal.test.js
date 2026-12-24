const test = require('node:test');
const assert = require('node:assert/strict');
const {
  LIMITS, cleanText, readDocument, problemWith, sameText, isLegalType, readVersion,
} = require('../utils/legal');

const text = (extra = {}) => ({
  title: 'Privacy Policy',
  intro: 'What we collect.',
  content: '## 1. Who we are\nUCASAAPP is run by a company in India. Write to us if you have a question.',
  ...extra,
});

test('only the two known pages exist', () => {
  assert.equal(isLegalType('privacy'), true);
  assert.equal(isLegalType('terms'), true);
  assert.equal(isLegalType('admin'), false);
  assert.equal(isLegalType('__proto__'), false);
});

test('text is stored the way it was typed, without control characters', () => {
  assert.equal(cleanText('  ## Title \r\nline one\t \r\n\r\n- point\u0000\u0007  '), '## Title\nline one\n\n- point');
  // Marks that look like HTML stay plain text: the app never treats the text as HTML.
  assert.equal(cleanText('<script>alert(1)</script>'), '<script>alert(1)</script>');
});

test('the editor fields are cleaned and unknown fields are dropped', () => {
  const doc = readDocument({ title: '  Privacy \n Policy ', intro: null, content: 'a\r\nb', version: 99, publishedBy: 'x' });
  assert.deepEqual(doc, { title: 'Privacy Policy', intro: '', content: 'a\nb' });
  assert.deepEqual(readDocument(undefined), { title: '', intro: '', content: '' });
});

test('a draft may be unfinished, a published text may not', () => {
  const empty = readDocument({});
  assert.equal(problemWith(empty), null);
  assert.match(problemWith(empty, { forPublish: true }), /title/);
  assert.match(problemWith(text({ content: 'Too short.' }), { forPublish: true }), /Write the text/);
  assert.equal(problemWith(text(), { forPublish: true }), null);
});

test('texts over the limits are refused, for a draft too', () => {
  assert.match(problemWith(text({ title: 'x'.repeat(LIMITS.title + 1) })), /title is too long/);
  assert.match(problemWith(text({ intro: 'x'.repeat(LIMITS.intro + 1) })), /short description is too long/);
  assert.match(problemWith(text({ content: 'x'.repeat(LIMITS.content + 1) })), /text is too long/);
  assert.equal(problemWith(text({ content: 'x'.repeat(LIMITS.content) })), null);
});

test('publishing the same text again is noticed', () => {
  assert.equal(sameText(text(), text()), true);
  assert.equal(sameText(text(), text({ content: `${text().content} More.` })), false);
  assert.equal(sameText(text(), text({ title: 'Privacy policy' })), false);
  assert.equal(sameText(null, text()), false);
});

test('a version number is a whole number from 1', () => {
  assert.equal(readVersion('3'), 3);
  assert.equal(readVersion(12), 12);
  ['0', '-1', '1.5', '1e3', 'abc', '', '01', '9999999', '{"$gt":0}'].forEach((bad) => assert.equal(readVersion(bad), null));
});
