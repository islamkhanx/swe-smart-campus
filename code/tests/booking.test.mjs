import test from 'node:test';
import assert from 'node:assert/strict';
import { canBook, evaluateBooking } from '../src/booking.mjs';

const fixture = (start, end, extra = {}) => ({ start, end, now: 540, blocked: false,
  bookings: [{ start: 600, end: 660 }], ...extra });

const cases = [
  ['T01 touching after', 660, 720, {}, true],
  ['T02 starts now', 540, 570, {}, false],
  ['T03 zero duration', 720, 720, {}, false],
  ['T04 reversed', 750, 720, {}, false],
  ['T05 past day end', 1380, 1441, {}, false],
  ['T06 exactly 120', 720, 840, {}, true],
  ['T07 121 minutes', 720, 841, {}, false],
  ['T08 touching before', 570, 600, {}, true],
  ['T09 partial overlap', 630, 690, {}, false],
  ['T10 contains booking', 570, 690, {}, false],
  ['T11 inside booking', 615, 645, {}, false],
  ['T12 identical booking', 600, 660, {}, false],
  ['T13 blocked', 660, 720, { blocked: true }, false],
  ['T14 no bookings', 630, 690, { bookings: [] }, true],
  ['T16 second booking overlaps', 780, 810,
    { bookings: [{ start: 600, end: 660 }, { start: 770, end: 830 }] }, false],
  ['T17 exact day end', 1380, 1440, {}, true],
  ['T18 negative start', -1, 30, {}, false],
  ['T19 past', 500, 530, {}, false],
  ['T20 fractional minutes', 660.5, 720, {}, false],
  ['T21 numeric text', '660', 720, {}, false],
  ['T22 NaN', NaN, 720, {}, false],
  ['T23 invalid fixture', 660, 720, { bookings: [{ start: 700, end: 690 }] }, false],
];
for (const [name, start, end, extra, expected] of cases) {
  test(name, () => assert.equal(canBook(fixture(start, end, extra)), expected));
}
test('T15 booking data and order remain unchanged on success and rejection', () => {
  const input = fixture(840, 900, { bookings: [{ start: 770, end: 830 }, { start: 600, end: 660 }] });
  const before = structuredClone(input);
  assert.equal(canBook(input), true);
  assert.deepEqual(input, before);
  input.start = 780; input.end = 810;
  const beforeRejection = structuredClone(input);
  assert.equal(canBook(input), false);
  assert.deepEqual(input, beforeRejection);
});
test('T24 decision and reason agree', () => {
  assert.deepEqual(evaluateBooking(fixture(660, 720)), { isAvailable: true, reasonCode: 'AVAILABLE' });
  assert.deepEqual(evaluateBooking(fixture(630, 690)), { isAvailable: false, reasonCode: 'OVERLAP' });
});
test('An invalid timetable row gives INVALID on either side of an overlapping row', () => {
  const overlap = { start: 600, end: 660 };
  const invalid = { start: 700, end: 690 };
  for (const bookings of [[overlap, invalid], [invalid, overlap]]) {
    assert.deepEqual(evaluateBooking(fixture(630, 690, { bookings })), {
      isAvailable: false, reasonCode: 'INVALID'
    });
  }
});
