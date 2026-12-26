import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const directory = process.argv[2];
if (!directory) throw new Error('Usage: pnpm release:stage /tmp/gamebus-frontend-release-...');
const run = (command, args, output = false) => execFileSync(command, args, { encoding: 'utf8', stdio: output ? ['ignore', 'pipe', 'pipe'] : 'inherit' });
const git = (...args) => run('git', args, true).trim();
if (git('status', '--porcelain')) throw new Error('Release staging needs the clean reviewed source.');
const remote = git('remote', 'get-url', 'origin');
const repository = remote.match(/github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?$/)?.[1];
if (!repository) throw new Error('Cannot identify the GitHub repository.');
const artifact = path.resolve(directory);
const manifestPath = path.join(artifact, 'release-manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const archive = path.join(artifact, 'frontend-dist.tar.gz');
run('python3', ['scripts/verify-release-artifact.py', '--archive', archive, '--manifest', manifestPath,
  '--expected-commit', manifest.sourceCommit, '--expected-tree', git('rev-parse', 'HEAD^{tree}'), '--config', 'scripts/release-checks.json']);
const sourceCommit = run('gh', ['api', 'repos/' + repository + '/git/ref/heads/main', '--jq', '.object.sha'], true).trim();
const sourceTree = run('gh', ['api', 'repos/' + repository + '/git/commits/' + sourceCommit, '--jq', '.tree.sha'], true).trim();
if (sourceTree !== manifest.sourceTree) throw new Error('main differs from the locally validated source. Integrate it and revalidate.');
manifest.sourceCommit = sourceCommit;
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
const tag = 'frontend-artifact-' + sourceCommit;
const notes = path.join(artifact, 'staging-notes.md');
writeFileSync(notes, 'Locally validated Gamebus frontend build.\nSource: ' + sourceCommit + '\nTree: ' + sourceTree + '\nArchive SHA-256: ' + manifest.archiveSha256 + '\n');
run('gh', ['release', 'create', tag, archive, manifestPath, '--repo', repository, '--draft', '--target', sourceCommit,
  '--title', 'Validated frontend ' + sourceCommit.slice(0, 12), '--notes-file', notes]);
run('gh', ['workflow', 'run', 'deploy.yml', '--repo', repository, '--ref', 'main', '-f', 'release_tag=' + tag, '-f', 'notify=false']);
console.log('Upload-only deployment dispatched for ' + sourceCommit);
