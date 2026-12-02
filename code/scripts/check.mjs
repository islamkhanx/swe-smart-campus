import { readdir, readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
let files = 0;
for (const folder of ['src', 'tests', 'scripts']) {
  for (const name of await readdir(folder)) {
    if (!name.endsWith('.mjs')) continue;
    const file = path.join(folder, name);
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    if (result.status !== 0) throw new Error(result.stderr);
    const text = await readFile(file, 'utf8');
    if (/\t| +$/m.test(text)) throw new Error(`Whitespace style issue: ${file}`);
    if (folder === 'src' && /\b(?:eval|Function)\s*\(|\.innerHTML\s*=|https?:\/\//.test(text)) {
      throw new Error(`Review unsafe sink or external service: ${file}`);
    }
    files += 1;
  }
}
console.log(`PASS: syntax and narrow whitespace/unsafe-sink checks for ${files} JavaScript files.`);
console.log('This is not a full linter or static type checker. See the readiness audit.');
