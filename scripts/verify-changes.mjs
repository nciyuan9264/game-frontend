import { spawn, execFileSync } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { listFiles, planForRoot } from './release-plan.mjs';

const root = process.cwd();
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const staged = execFileSync('git', ['diff', '--cached', '--name-only', '--no-renames', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
if (!staged.length) { console.log('No staged changes to verify. Stage the intended change with git add first.'); process.exit(0); }
// The hook implementation must match the staged implementation used to select checks.
const toolingDirty = git('diff', '--name-only', '--', 'scripts', '.githooks');
if (toolingDirty) throw Error('Stage verification script changes before running the commit checks: ' + toolingDirty);
const tree = git('write-tree');
const base = git('rev-parse', '--verify', 'HEAD');
const reportPath = path.resolve(git('rev-parse', '--git-path', 'gamebus-precommit-report.json'));
const full = process.argv.includes('--full');
if (!process.argv.includes('--plan') && existsSync(reportPath)) {
  const previous = JSON.parse(readFileSync(reportPath, 'utf8'));
  if (previous.status === 'passed' && previous.tree === tree && previous.base === base && (!full || previous.full) && Date.now() - Date.parse(previous.validatedAt) < 900_000) {
    console.log('Staged tree already passed the selected checks: ' + tree); process.exit(0);
  }
}
const output = mkdtempSync(path.join(tmpdir(), 'gamebus-precommit-'));
const snapshot = path.join(output, 'source');
mkdirSync(snapshot);
execFileSync('git', ['checkout-index', '--all', '--prefix=' + snapshot + '/'], { cwd: root });
const packageWithoutVerification = value => {
  const result = JSON.parse(value);
  for (const key of ['prepare', 'verify:release', 'verify:changes', 'release:plan', 'release:stage', 'hooks:install', 'test:release-tools']) delete result.scripts?.[key];
  return JSON.stringify(result);
};
const packageOnlyTooling = packageWithoutVerification(readFileSync(path.join(snapshot, 'package.json'), 'utf8')) === packageWithoutVerification(git('show', 'HEAD:package.json'));
const plan = planForRoot(snapshot, staged, { full, packageOnlyTooling });
writeFileSync(path.join(output, 'plan.json'), JSON.stringify(plan, null, 2));
console.log('Selected scopes: ' + plan.scopes.join(', '));
console.log('Plan and verification logs: ' + output);
if (process.argv.includes('--plan')) { console.log(JSON.stringify(plan, null, 2)); process.exit(0); }
const env = { ...process.env };
for (const name of git('rev-parse', '--local-env-vars').split('\n')) delete env[name];
const active = new Set();
const checks = [];
const stop = child => { if (!child?.pid || child.exitCode != null) return; try { process.kill(-child.pid, 'SIGTERM'); } catch (error) { if (error.code !== 'ESRCH') throw error; } };
const run = (name, command, args, extraEnv = {}) => new Promise((resolve, reject) => {
  const log = createWriteStream(path.join(output, name + '.log'));
  const child = spawn(command, args, { cwd: snapshot, env: { ...env, ...extraEnv }, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  active.add(child); console.log('Running ' + name);
  child.stdout.pipe(log, { end: false }); child.stderr.pipe(log, { end: false });
  child.on('error', reject);
  child.on('close', code => {
    active.delete(child); log.end();
    if (code !== 0) reject(Error(name + ' failed; see ' + path.join(output, name + '.log')));
    else { checks.push({ name, status: 'passed', command: [command, ...args] }); console.log(name + ' passed'); resolve(); }
  });
});
let preview;
for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143]]) process.on(signal, () => {
  stop(preview); for (const child of active) stop(child); process.exit(code);
});
try {
  if (plan.typecheck || plan.lintAll || plan.lintFiles.length || plan.unitTests.length || plan.browserSpecs.length) {
    if (!existsSync(path.join(root, 'node_modules'))) throw Error('Install locked dependencies with pnpm install --frozen-lockfile before committing.');
    // A local copy also keeps Vite font requests inside the snapshot serving root.
    execFileSync('cp', ['-a', '--reflink=auto', path.join(root, 'node_modules'), path.join(snapshot, 'node_modules')]);
  }
  const backend = process.env.GAMEBUS_BACKEND_DIR || path.resolve(root, '../game-platform');
  if (existsSync(backend)) symlinkSync(backend, path.join(output, 'game-platform'), 'dir');
  const initial = [];
  if (plan.tooling) {
    const nodeTests = listFiles(snapshot, 'scripts').filter(file => file.endsWith('.test.mjs'));
    if (nodeTests.length) initial.push(run('tooling', process.execPath, ['--test', ...nodeTests]));
    for (const file of listFiles(snapshot, 'scripts').filter(file => file.endsWith('.mjs'))) execFileSync(process.execPath, ['--check', file], { cwd: snapshot });
    execFileSync('sh', ['-n', '.githooks/pre-commit'], { cwd: snapshot });
  }
  if (plan.lintAll) initial.push(run('lint', 'pnpm', ['lint']));
  else if (plan.lintFiles.length) initial.push(run('lint', 'pnpm', ['exec', 'eslint', ...plan.lintFiles, '--max-warnings', '0']));
  if (plan.typecheck) initial.push(run('typecheck', 'pnpm', ['exec', 'tsc', '--noEmit']));
  if (plan.unitAll) initial.push(run('unit', 'pnpm', ['test']));
  else if (plan.unitTests.length) initial.push(run('unit', 'pnpm', ['exec', 'vitest', 'run', ...plan.unitTests]));
  if (plan.uiBaseline) initial.push(run('ui-baseline', 'pnpm', ['check:ui-baseline']));
  await Promise.all(initial);
  if (plan.build) await run('build', 'pnpm', ['build']);
  const browserEnv = { GAMEBUS_BACKEND_DIR: backend, GAME_RELEASE_DEV_EXPECT_TIMEOUT: '30000', PLAYWRIGHT_PORT: process.env.PLAYWRIGHT_PORT || '4281' };
  if (plan.browserSpecs.length) await run('browser', 'pnpm', ['exec', 'playwright', 'test', ...plan.browserSpecs, '--workers=4', '--retries=0', '--reporter=line', '--output=' + path.join(output, 'browser-results')], browserEnv);
  if (plan.productionSpecs.length) {
    const port = process.env.GAME_RELEASE_PREVIEW_PORT || '4282';
    preview = spawn('pnpm', ['preview', '--host', '127.0.0.1', '--port', port, '--strictPort'], { cwd: snapshot, env, stdio: 'ignore', detached: true });
    const url = 'http://127.0.0.1:' + port;
    let ready = false;
    for (let n = 0; n < 120; n++) {
      if (preview.exitCode != null) throw Error('Production preview exited');
      try { if ((await fetch(url)).ok) { ready = true; break; } } catch {}
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    if (!ready) throw Error('Production preview unavailable');
    await run('production', 'pnpm', ['exec', 'playwright', 'test', ...plan.productionSpecs, '--workers=4', '--retries=0', '--reporter=line', '--output=' + path.join(output, 'production-results')], { ...browserEnv, PLAYWRIGHT_PRODUCTION: '1', REGRESSION_FRONTEND_URL: url });
  }
  if (git('write-tree') !== tree || git('rev-parse', 'HEAD') !== base) throw Error('Staged source changed during verification; run checks again.');
  const report = { status: 'passed', tree, base, full, validatedAt: new Date().toISOString(), plan, checks, output };
  writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log('Selected staged-source checks passed. Commit, then push to main to build and deploy.');
} finally { stop(preview); for (const child of active) stop(child); }
