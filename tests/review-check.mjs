import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { evaluateBooking } from '../code/src/booking.mjs';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright-core');
const codeUrl = process.env.CODE_URL || 'http://127.0.0.1:4176/';
const plan = JSON.parse(await readFile(new URL('cases.json', import.meta.url), 'utf8'));
const resultsDirectory = process.env.RESULTS_DIR || fileURLToPath(new URL('../rerun-results/', import.meta.url));
const results = JSON.parse(await readFile(resolve(resultsDirectory, 'browser-results.json'), 'utf8'));
const outcomes = [];

function record(id, description, passed, actual) {
  outcomes.push(passed);
  console.log(id, passed ? 'PASS' : 'FAIL', description, JSON.stringify(actual));
}

console.log('Review regressions', new Date().toISOString());
const good = {start: 600, end: 660};
const bad = {start: 700, end: 690};
const request = {start: 630, end: 690, now: 540, blocked: false};
const reasons = [[good, bad], [bad, good]].map(bookings => evaluateBooking({...request, bookings}).reasonCode);
record('R1', 'Malformed timetable gives INVALID in either row order',
  reasons.every(reason => reason === 'INVALID'), reasons);

const browser = await chromium.launch(process.env.CHROME_BIN
  ? {executablePath: process.env.CHROME_BIN} : {channel: 'chrome'});
try {
  for (const mode of ['JavaScript disabled', 'Entry module unavailable']) {
    const page = await browser.newPage({javaScriptEnabled: mode !== 'JavaScript disabled'});
    try {
      if (mode === 'Entry module unavailable') {
        await page.route('**/src/app.mjs', route => route.abort('failed'));
      }
      await page.goto(codeUrl);
      const button = page.getByRole('button', {name: /check availability/i});
      const enabled = await button.isEnabled();
      if (enabled) await button.click();
      const message = (await page.locator('#result').innerText()).trim();
      const query = new URL(page.url()).search;
      record('R2', mode, !enabled && query === '' && /unavailable/i.test(message),
        {enabled, query, message});
    } finally { await page.close(); }
  }
} finally { await browser.close(); }

const planned = plan.cases.map(row => row.id);
for (const track of results.tracks) {
  const seen = track.rows.map(row => row.id);
  record('R3', track.name + ' executed the full plan',
    JSON.stringify(seen) === JSON.stringify(planned), {planned: planned.length, observed: seen.length});
}
if (outcomes.some(passed => !passed)) process.exitCode = 1;
