import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright-core');
const contract = JSON.parse(await readFile(new URL('cases.json', import.meta.url), 'utf8'));
const output = process.env.RESULTS_DIR || fileURLToPath(new URL('../rerun-results/', import.meta.url));
const targets = [
  { name: 'Code-based', url: process.env.CODE_URL || 'http://127.0.0.1:4176/', key: 'code' },
  { name: 'Node-RED', url: process.env.FLOW_URL || 'http://127.0.0.1:18816/check', key: 'flow' }
];
const explanations = {
  AVAILABLE: /free|available for/i, OVERLAP: /overlap/i, BLOCKED: /block/i,
  INVALID: /positive/i, PAST: /after|later/i, DURATION: /120/
};

async function snapshot(page, key) {
  if (key === 'code') {
    return page.evaluate(async () => (await import('./src/fixtures.mjs')).BOOKINGS);
  }
  return page.locator('.booking').evaluateAll(rows => rows.map(row => ({
    start: Number(row.dataset.start), end: Number(row.dataset.end)
  })));
}

async function checkTarget(browser, target) {
  const startedAt = new Date().toISOString();
  const started = performance.now();
  const page = await browser.newPage();
  try {
    await page.goto(target.url);
    const before = await snapshot(page, target.key);
    const rows = [];
    for (const t of contract.cases) {
      if (t.expectedBookings) {
        const after = await snapshot(page, target.key);
        let passed = true;
        try {
          assert.deepEqual(before, t.expectedBookings);
          assert.deepEqual(after, before);
        } catch (error) {
          if (!(error instanceof assert.AssertionError)) throw error;
          passed = false;
        }
        rows.push({id: t.id, before, after, passed});
        continue;
      }
      await page.locator('#start').fill(String(t.start));
      await page.locator('#duration').fill(String(t.duration));
      await page.locator('#blocked').setChecked(t.blocked);
      await page.getByRole('button', {name: /check availability/i}).click();
      const result = page.locator('#result');
      await result.waitFor({ state: 'visible' });
      const message = (await result.innerText()).replace(/\s+/g, ' ').trim();
      const value = await result.getAttribute('data-available');
      const reasonCode = await result.getAttribute(target.key === 'code' ? 'data-reason-code' : 'data-code');
      const passed = value === String(t.isAvailable) && reasonCode === t.reasonCode &&
        message.startsWith(t.isAvailable ? 'Available' : 'Unavailable') && explanations[t.reasonCode].test(message);
      rows.push({id: t.id, isAvailable: value === 'true', rawBoolean: value, reasonCode, message, passed});
    }
    assert.deepEqual(rows.map(row => row.id), contract.cases.map(test => test.id));
    return {name: target.name, startedAt, finishedAt: new Date().toISOString(),
      elapsedMs: Math.round(performance.now() - started), rows};
  } finally { await page.close(); }
}

await mkdir(output, { recursive: true });
const browser = await chromium.launch(process.env.CHROME_BIN
  ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' });
try {
  const observed = { startedAt: new Date().toISOString(), browser: browser.version(), tracks: [] };
  for (const target of targets) observed.tracks.push(await checkTarget(browser, target));
  observed.finishedAt = new Date().toISOString();
  await writeFile(resolve(output, 'browser-results.json'), JSON.stringify(observed, null, 2) + '\n');
  for (const track of observed.tracks) {
    console.log(track.name);
    for (const row of track.rows) {
      const detail = row.before ? JSON.stringify(row.before) + ' → ' + JSON.stringify(row.after) : row.message;
      console.log(row.id, row.passed ? 'PASS' : 'FAIL', detail);
    }
    console.log(`Total: ${track.rows.filter(r => r.passed).length}/${track.rows.length} passed (${track.elapsedMs} ms)`);
  }
  if (observed.tracks.some(track => track.rows.some(row => !row.passed))) process.exitCode = 1;
} finally { await browser.close(); }
