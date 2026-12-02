// Read-only, offline review for the original or revised local room checker.
// Run from the submission folder: node evidence/review/inspect.mjs .
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

const root = path.resolve(process.argv[2] || '.');
const read = (name) => readFile(path.join(root, name), 'utf8');
const load = (name) => import(pathToFileURL(path.join(root, name)).href);
const json = async (name) => JSON.parse(await read(name));
const hash = (text) => createHash('sha256').update(text).digest('hex');
const source = async (name) => {
  const text = await read(name);
  return { text, hash: hash(text) };
};
async function tree(name) {
  const paths = [];
  for (const entry of await readdir(path.join(root, name), { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.node-red') continue;
    const child = path.join(name, entry.name);
    if (entry.isDirectory()) paths.push(...await tree(child));
    if (entry.isFile()) paths.push(child);
  }
  return paths.sort();
}

const { evaluateBooking } = await load('code/src/booking.mjs');
const { checkRequest } = await load('code/src/request.mjs');
const { BOOKINGS } = await load('code/src/fixtures.mjs');
const app = await source('code/src/app.mjs');
const html = await source('code/index.html');
const harness = await source('tests/browser-check.mjs');
const flows = await json('low-code/flows.json');
const template = flows.find((node) => node.type === 'template').template;
const settings = (await load('low-code/settings.cjs')).default;
const overlap = { start: 600, end: 660 };
const damaged = { start: 710, end: 690 };
const testSlots = (bookings) =>
  evaluateBooking({ start: 630, end: 690, now: 540, blocked: false, bookings });
const before = JSON.stringify(BOOKINGS);
const calls = [
  { start: '720', duration: '60', blocked: false },
  { start: '630', duration: '60', blocked: false },
  { start: '720', duration: '60', blocked: true },
  { start: 'afternoon', duration: '60', blocked: false },
  { start: '720', duration: '1.5', blocked: false },
  { start: '660', duration: '30', blocked: false },
  { start: '720', duration: '60', blocked: false }
];
const results = calls.map(({ start, duration, blocked }) => ({
  start, duration, blocked, ...checkRequest(start, duration, blocked)
}));
const lockSummary = async (name) => {
  const packages = (await json(name)).packages;
  const entries = Object.entries(packages).filter(([id]) => id !== '');
  return {
    packageRecords: entries.length,
    integrityFields: entries.filter(([, data]) => typeof data.integrity === 'string').length,
    topLevelDependencies: packages[''].dependencies ?? {},
    topLevelDevDependencies: packages[''].devDependencies ?? {},
    versions: Object.fromEntries(['node-red', 'express', 'jsonata', 'mustache', 'playwright-core']
      .filter((id) => packages['node_modules/' + id])
      .map((id) => [id, packages['node_modules/' + id].version]))
  };
};
const files = (await Promise.all(['code','low-code','tests'].map(tree))).flat();
const highRiskNames = files.filter((f) => /(^|\/)(\.env($|\.)|flows_cred\.json$|\.npmrc$|id_(rsa|ed25519)$)|\.(key|pem|p12|pfx)$/i.test(f));
const secretPatterns = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/,
  /\bgh[pousr]_[A-Za-z0-9]{30,}\b/,
  /https?:\/\/[^\s/:@"']+:[^\s/@"']+@/i
];
const contentMatches = [];
for (const f of files) {
  if ((await stat(path.join(root,f))).size > 1500000) continue;
  const text = await read(f);
  if (secretPatterns.some((re) => re.test(text))) contentMatches.push(f);
}
const flowWrites = flows.flatMap((node) =>
  (node.rules ?? []).filter((r) => r.t === 'set' && r.pt === 'flow')
    .map((r) => ({ node: node.name, property: r.p })));
const report = {
  reviewedAt: new Date().toISOString(), snapshot: path.basename(root), runtime: process.version,
  evidenceHashes: { app: app.hash, html: html.hash, harness: harness.hash },
  findingOrder: { badLast: testSlots([overlap, damaged]), badFirst: testSlots([damaged, overlap]) },
  startup: {
    disabledControlInInitialHtml: /<(?:fieldset|button)\b[^>]*\bdisabled\b/i.test(html.text),
    noscript: /<noscript\b/i.test(html.text),
    initialStatus: html.text.match(/<[^>]+id="result"[^>]*>([^<]*)</i)?.[1] ?? null
  },
  runner: {
    usesFirstSevenOnly: /\.slice\(0,\s*7\)/.test(harness.text),
    assumesEighthPosition: /cases\[7\]/.test(harness.text),
    declaredIds: (await json('tests/cases.json')).cases.map((t) => t.id)
  },
  outputReview: {
    writesResultAsText: /result\.textContent\s*=/.test(app.text),
    applicationHtmlInsertion: /\.innerHTML\s*=|\.outerHTML\s*=|insertAdjacentHTML\(|document\.write\(/.test(app.text),
    unescapedFlowInterpolation: /\{\{\{|\{\{\s*&/.test(template)
  },
  repeatedChecks: {
    calls: results, before: JSON.parse(before), after: BOOKINGS,
    snapshotEqual: before === JSON.stringify(BOOKINGS),
    frozenArray: Object.isFrozen(BOOKINGS), frozenEntries: BOOKINGS.every(Object.isFrozen)
  },
  supplyChain: {
    localAppRuntimeImports: app.text.split('\n').filter((line) => /^import\s/.test(line)),
    runtimeLock: await lockSummary('low-code/package-lock.json'),
    testLock: await lockSummary('tests/package-lock.json'),
    advisoryServiceQueried: false
  },
  localPermissions: {
    previewLoopbackInSource: (await read('code/scripts/serve.mjs')).includes("'127.0.0.1'"),
    flowListenHost: settings.uiHost, adminRoot: settings.httpAdminRoot,
    adminAuthConfigured: Boolean(settings.adminAuth), functionExternalModules: settings.functionExternalModules,
    autoInstall: settings.externalModules?.autoInstall, palette: settings.externalModules?.palette,
    flowNodeTypes: [...new Set(flows.map((node) => node.type))].sort(),
    flowWrites, replyHeaders: flows.find((node) => node.type === 'http response')?.headers
  },
  secretIndicatorCheck: {
    includedTrees: ['code','low-code','tests'], filesExamined: files.length,
    suspiciousFilenames: highRiskNames, matchingFiles: contentMatches,
    coverage: 'Common private-key, token, embedded-password and filename patterns. Values are never logged.'
  }
};
console.log(JSON.stringify(report, null, 2));
