import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createWriteStream, readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import path from 'node:path';

const root = process.cwd();
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
if (git('status', '--porcelain')) throw new Error('Commit or preserve working changes before validating a release.');
const commit = git('rev-parse', 'HEAD'), tree = git('rev-parse', 'HEAD^{tree}');
const config = JSON.parse(readFileSync('scripts/release-checks.json', 'utf8'));
const defaultWorkers = Math.min(8, Math.max(1, Math.floor(availableParallelism() / 2)));
const readWorkers = name => {
  const value = process.env[name] === undefined ? defaultWorkers : Number(process.env[name]);
  if (!Number.isInteger(value) || value < 1) throw new Error(name + ' must be a positive integer.');
  return value;
};
const browserWorkers = readWorkers('GAME_RELEASE_BROWSER_WORKERS');
const productionWorkers = readWorkers('GAME_RELEASE_PRODUCTION_WORKERS');
const browserRetries = Number(process.env.GAME_RELEASE_BROWSER_RETRIES || '0');
if (!Number.isInteger(browserRetries) || browserRetries < 0 || browserRetries > 1) throw new Error('GAME_RELEASE_BROWSER_RETRIES must be 0 or 1.');
const output = mkdtempSync(path.join(tmpdir(), 'gamebus-frontend-release-'));
const checks = [];
const active = new Set();
const stop = child => { if (!child?.pid || child.exitCode != null) return; try { if (process.platform === 'win32') child.kill('SIGTERM'); else process.kill(-child.pid, 'SIGTERM'); } catch (error) { if (error.code !== 'ESRCH') throw error; } };
const run = (name, command, args, env = process.env) => new Promise((resolve, reject) => {
  const log = createWriteStream(path.join(output, name + '.log'));
  const child = spawn(command, args, { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'], detached: process.platform !== 'win32' });
  active.add(child);
  console.log('Running ' + name + ' (log: ' + path.join(output, name + '.log') + ')');
  child.stdout.pipe(log, { end: false }); child.stderr.pipe(log, { end: false });
  child.on('error', reject);
  child.on('close', code => {
    active.delete(child);
    log.end();
    if (code !== 0) reject(new Error(name + ' failed; see ' + path.join(output, name + '.log')));
    else { checks.push({ name, status: 'passed', command: [command, ...args] }); console.log(name + ' passed'); resolve(); }
  });
});
let preview;
try {
  await Promise.all([
    run('lint', 'pnpm', ['lint']),
    run('unit', 'pnpm', ['test']),
    run('build', 'pnpm', ['build']),
    run('ui-baseline', 'pnpm', ['check:ui-baseline']),
    run('release-artifact-tests', 'python3', ['scripts/verify-release-artifact.test.py']),
  ]);
  const previewPort = process.env.GAME_RELEASE_PREVIEW_PORT || '4182';
  const previewLog = createWriteStream(path.join(output, 'preview.log'));
  preview = spawn('pnpm', ['preview', '--host', '127.0.0.1', '--port', previewPort, '--strictPort'], { stdio: ['ignore', 'pipe', 'pipe'], detached: process.platform !== 'win32' });
  let announced = false;
  preview.stdout.on('data', chunk => { if (String(chunk).includes('http://127.0.0.1:' + previewPort)) announced = true; });
  preview.on('close', () => previewLog.end());
  preview.stdout.pipe(previewLog, { end: false }); preview.stderr.pipe(previewLog, { end: false });
  const previewURL = 'http://127.0.0.1:' + previewPort;
  let ready = false;
  for (let i = 0; i < 100; i++) {
    if (preview.exitCode != null) throw new Error('Production preview stopped before verification.');
    try { if (announced && (await fetch(previewURL)).ok) { ready = true; break; } } catch { /* wait for Vite */ }
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  if (!ready) throw new Error('Production preview did not become ready.');
  console.log('Browser workers: development=' + browserWorkers + ', production=' + productionWorkers + ', retries=' + browserRetries);
  await Promise.all([
    run('browser', 'pnpm', ['exec', 'playwright', 'test', ...config.browserSpecs, '--workers=' + browserWorkers, '--reporter=line', '--retries=' + browserRetries, '--output=' + path.join(output, 'browser-results')]),
    run('production', 'pnpm', ['exec', 'playwright', 'test', ...config.productionSpecs, '--workers=' + productionWorkers, '--reporter=line', '--retries=' + browserRetries, '--output=' + path.join(output, 'production-results')],
      { ...process.env, PLAYWRIGHT_PRODUCTION: '1', REGRESSION_FRONTEND_URL: previewURL }),
  ]);
  if (git('status', '--porcelain') || git('rev-parse', 'HEAD^{tree}') !== tree) throw new Error('Source changed while checks ran.');
  const archive = path.join(output, 'frontend-dist.tar.gz');
  execFileSync('tar', ['-czf', archive, '-C', path.join(root, 'dist'), '.']);
  const archiveSha256 = createHash('sha256').update(readFileSync(archive)).digest('hex');
  const manifest = { schemaVersion: 1, sourceCommit: commit, sourceTree: tree, archiveSha256, validatedAt: new Date().toISOString(), checks };
  const manifestPath = path.join(output, 'release-manifest.json');
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  execFileSync('python3', ['scripts/verify-release-artifact.py', '--archive', archive, '--manifest', manifestPath,
    '--expected-commit', commit, '--expected-tree', tree, '--config', 'scripts/release-checks.json'], { stdio: 'inherit' });
  console.log('Validated release bundle: ' + output);
} finally { stop(preview); for (const child of active) stop(child); }
