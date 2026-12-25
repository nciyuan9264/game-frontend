import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const baseline = JSON.parse(readFileSync('docs/game-ui-baseline.json', 'utf8'));
const check = spawnSync(process.execPath, ['scripts/check-ui-baseline.mjs'], { stdio: 'inherit' });
if (check.status !== 0) process.exit(check.status ?? 1);
const result = spawnSync('pnpm', ['exec', 'playwright', 'test', ...baseline.regressionSpecs, '--workers=4', ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(result.status ?? 1);
