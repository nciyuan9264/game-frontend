import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

function fixture() {
  const root = mkdtempSync(path.join(tmpdir(), 'gamebus-hook-test-'));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const write = (file, contents) => { mkdirSync(path.dirname(path.join(root, file)), { recursive: true }); writeFileSync(path.join(root, file), contents); };
  git('init'); git('config', 'user.name', 'Hook fixture'); git('config', 'user.email', 'hook@example.invalid');
  for (const file of ['scripts/verify-changes.mjs', 'scripts/release-plan.mjs', '.githooks/pre-commit']) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true }); copyFileSync(file, path.join(root, file));
  }
  chmodSync(path.join(root, '.githooks/pre-commit'), 0o755);
  write('.gitignore', 'node_modules\n');
  write('package.json', '{"scripts":{}}');
  write('scripts/release-checks.json', '{"browserSpecs":[],"productionSpecs":[]}');
  write('src/features/home/model/gameCatalog.ts', "export const gameCatalog = [{key:'catan'}];");
  write('src/features/catan/Play.ts', 'initial source');
  write('src/features/catan/Play.test.ts', 'test fixture');
  write('e2e/catan-smoke.spec.ts', 'test fixture');
  git('add', '.'); git('commit', '-m', 'initial fixture'); git('config', 'core.hooksPath', '.githooks');
  mkdirSync(path.join(root, 'node_modules'));
  const bin = mkdtempSync(path.join(tmpdir(), 'gamebus-fake-pnpm-'));
  writeFileSync(path.join(bin, 'pnpm'), `#!/usr/bin/env node\nconst fs=require('node:fs');\nconst text=fs.readFileSync('src/features/catan/Play.ts','utf8');\nfs.appendFileSync(process.env.HOOK_OBSERVATIONS,JSON.stringify({args:process.argv.slice(2),text,cwd:process.cwd()})+'\\n');\nprocess.exit(process.env.HOOK_FAIL==='1'?9:0);\n`);
  chmodSync(path.join(bin, 'pnpm'), 0o755);
  return { root, git, write, bin, cleanup() { rmSync(root, { recursive: true, force: true }); rmSync(bin, { recursive: true, force: true }); } };
}

test('real git commit validates staged content while leaving unstaged content intact', () => {
  const f = fixture();
  try {
    f.write('src/features/catan/Play.ts', 'staged source'); f.git('add', 'src/features/catan/Play.ts');
    f.write('src/features/catan/Play.ts', 'private unstaged source');
    const observations = path.join(f.bin, 'observations.jsonl');
    const result = spawnSync('git', ['commit', '-m', 'verified fixture'], { cwd: f.root, encoding: 'utf8', env: { ...process.env, PATH: f.bin + ':' + process.env.PATH, HOOK_OBSERVATIONS: observations } });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const seen = readFileSync(observations, 'utf8').trim().split('\n').map(line => JSON.parse(line));
    assert.ok(seen.length >= 4);
    assert.ok(seen.every(item => item.text === 'staged source' && item.cwd !== f.root));
    assert.equal(f.git('show', 'HEAD:src/features/catan/Play.ts'), 'staged source');
    assert.equal(readFileSync(path.join(f.root, 'src/features/catan/Play.ts'), 'utf8'), 'private unstaged source');
  } finally { f.cleanup(); }
});

test('failed checks stop git commit and do not create a passed validation record', () => {
  const f = fixture();
  try {
    const before = f.git('rev-parse', 'HEAD');
    f.write('src/features/catan/Play.ts', 'staged failing source'); f.git('add', 'src/features/catan/Play.ts');
    const result = spawnSync('git', ['commit', '-m', 'must fail'], { cwd: f.root, encoding: 'utf8', env: { ...process.env, PATH: f.bin + ':' + process.env.PATH, HOOK_OBSERVATIONS: path.join(f.bin, 'observations.jsonl'), HOOK_FAIL: '1' } });
    assert.notEqual(result.status, 0);
    assert.match(result.stdout + result.stderr, /failed/);
    assert.equal(f.git('rev-parse', 'HEAD'), before);
    assert.equal(existsSync(path.join(f.root, '.git/gamebus-precommit-report.json')), false);
  } finally { f.cleanup(); }
});

test('passing staged verification is reused only for the same staged tree', () => {
  const f = fixture();
  try {
    f.write('src/features/catan/Play.ts', 'staged source'); f.git('add', 'src/features/catan/Play.ts');
    const observations = path.join(f.bin, 'observations.jsonl');
    const env = { ...process.env, PATH: f.bin + ':' + process.env.PATH, HOOK_OBSERVATIONS: observations };
    const run = () => spawnSync(process.execPath, ['scripts/verify-changes.mjs'], { cwd: f.root, encoding: 'utf8', env });
    const first = run(); assert.equal(first.status, 0, first.stdout + first.stderr);
    const initial = readFileSync(observations, 'utf8');
    const second = run(); assert.equal(second.status, 0); assert.match(second.stdout, /already passed/);
    assert.equal(readFileSync(observations, 'utf8'), initial);
    f.write('src/features/catan/Play.ts', 'different staged source'); f.git('add', 'src/features/catan/Play.ts');
    assert.equal(run().status, 0);
    assert.ok(readFileSync(observations, 'utf8').length > initial.length);
  } finally { f.cleanup(); }
});

test('hook installation keeps an existing custom hook path', () => {
  const f = fixture();
  try {
    f.git('config', 'core.hooksPath', 'custom-hooks');
    const result = spawnSync(process.execPath, [path.resolve('scripts/install-git-hooks.mjs')], { cwd: f.root, encoding: 'utf8', env: { ...process.env, CI: '' } });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Existing hooksPath/);
    assert.equal(f.git('config', '--get', 'core.hooksPath'), 'custom-hooks');
  } finally { f.cleanup(); }
});

test('hook installation is skipped in CI and works in a normal clone', () => {
  const f = fixture();
  try {
    f.git('config', '--unset', 'core.hooksPath');
    const install = ci => spawnSync(process.execPath, [path.resolve('scripts/install-git-hooks.mjs')], { cwd: f.root, encoding: 'utf8', env: { ...process.env, CI: ci } });
    assert.equal(install('true').status, 0);
    assert.notEqual(spawnSync('git', ['config', '--get', 'core.hooksPath'], { cwd: f.root }).status, 0);
    const result = install(''); assert.equal(result.status, 0, result.stderr);
    assert.equal(f.git('config', '--get', 'core.hooksPath'), '.githooks');
  } finally { f.cleanup(); }
});
