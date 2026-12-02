import test from 'node:test';
import assert from 'node:assert/strict';
import { timeLabel } from '../src/time.mjs';
test('UI time labels preserve the same-day minute convention', () => {
  assert.equal(timeLabel('660'), '11:00');
  assert.equal(timeLabel('1440'), '24:00');
  assert.equal(timeLabel(''), 'Enter a time');
  assert.equal(timeLabel('660.5'), 'Use whole minutes, 0–1440');
});

test('The clock hint and form normalize signed whole minutes and reject scientific notation', () => {
  assert.equal(timeLabel(' +720 '), '12:00');
  assert.equal(timeLabel('1e2'), 'Use whole minutes, 0–1440');
});
