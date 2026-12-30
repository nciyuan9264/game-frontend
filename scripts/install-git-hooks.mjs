import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync } from 'node:fs';

if (!process.env.CI && existsSync('.githooks/pre-commit')) {
  try {
    execFileSync('git', ['rev-parse', '--git-dir'], { stdio: 'ignore' });
  } catch {
    process.exit(0); // Source archives and pre-commit snapshots have no Git metadata.
  }
  const previous = spawnSync('git', ['config', '--get', 'core.hooksPath'], { encoding: 'utf8' }).stdout.trim();
  if (previous && previous !== '.githooks') {
    throw new Error(`Existing hooksPath ${previous}; integrate .githooks/pre-commit into your existing hooks before committing.`);
  }
  chmodSync('.githooks/pre-commit', 0o755);
  execFileSync('git', ['config', 'core.hooksPath', '.githooks']);
  console.log('Installed staged-change pre-commit checks.');
}
