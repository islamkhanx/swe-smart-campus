import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkRequest } from '../src/request.mjs';
import { BOOKINGS, NOW, ROOM } from '../src/fixtures.mjs';

const contract = JSON.parse(readFileSync(new URL('../../tests/cases.json', import.meta.url), 'utf8'));
test('Every shared acceptance case runs against the unchanged fixture', async (t) => {
  assert.equal(ROOM, contract.room);
  assert.equal(NOW, contract.now);
  const before = structuredClone(BOOKINGS);
  for (const c of contract.cases) {
    if (c.expectedBookings) {
      await t.test(c.id + ' ' + c.scenario, () => {
        assert.deepEqual(before, c.expectedBookings);
        assert.deepEqual(BOOKINGS, before);
      });
    } else {
      await t.test(c.id + ' ' + c.scenario, () => {
        assert.deepEqual(checkRequest(String(c.start), String(c.duration), c.blocked), {
          isAvailable: c.isAvailable,
          reasonCode: c.reasonCode,
        });
      });
    }
  }
});
