import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planChanges, planForRoot } from './release-plan.mjs';

const browserSpecs = ['e2e/game-ui-contract.spec.ts', 'e2e/game-public-pages.spec.ts', 'e2e/game-session-terminal.spec.ts', 'e2e/result-share-visual.spec.ts', 'e2e/catan-motion.spec.ts'];
const productionSpecs = ['e2e/catan-motion.spec.ts', 'e2e/quoridor-quiet-result.spec.ts'];
const files = [...browserSpecs, ...productionSpecs, 'e2e/home-gallery.spec.ts', 'e2e/newgame-motion.spec.ts', 'src/features/catan/Play.test.tsx', 'src/features/quoridor/Play.test.tsx', 'src/features/game-core/result-share/ResultCard.test.tsx', 'src/components/GameUI/GameAppShell/index.test.tsx', 'src/features/catan/Play.tsx', 'e2e/catan-custom.spec.ts'];
const options = { files, games: ['catan', 'quoridor', 'newgame'], browserSpecs, productionSpecs };
const plan = paths => planChanges(paths, options);

test('documentation does not start runtime checks', () => {
  const selected = plan(['docs/frontend-release.md', 'AGENTS.md']);
  assert.deepEqual(selected.scopes, ['docs']);
  assert.equal(selected.typecheck, false);
  assert.equal(selected.build, false);
  assert.deepEqual(selected.browserSpecs, []);
});
test('workflow and verification tools select tooling tests', () => {
  const selected = plan(['.github/workflows/deploy.yml', '.githooks/pre-commit', 'scripts/release-plan.mjs']);
  assert.equal(selected.tooling, true);
  assert.equal(selected.typecheck, false);
  assert.deepEqual(selected.browserSpecs, []);
});
test('package verification commands alone remain a tooling change', () => {
  assert.deepEqual(planChanges(['package.json'], { ...options, packageOnlyTooling: true }).scopes, ['tooling']);
  assert.equal(plan(['package.json']).unitAll, true);
});
test('a game selects its own tests including specs outside the old release list', () => {
  const selected = plan(['src/features/catan/Play.tsx']);
  assert.deepEqual(selected.unitTests, ['src/features/catan/Play.test.tsx']);
  assert.deepEqual(selected.browserSpecs, ['e2e/catan-custom.spec.ts', 'e2e/catan-motion.spec.ts']);
  assert.deepEqual(selected.productionSpecs, ['e2e/catan-motion.spec.ts']);
  assert.equal(selected.lintAll, false);
  assert.equal(selected.typecheck, true);
});
test('share changes select the dedicated regression instead of every game', () => {
  const selected = plan(['src/features/game-core/result-share/ResultStandings.module.less']);
  assert.deepEqual(selected.browserSpecs, ['e2e/result-share-visual.spec.ts']);
  assert.deepEqual(selected.unitTests, ['src/features/game-core/result-share/ResultCard.test.tsx']);
  assert.equal(selected.build, true);
});
test('unit-test-only changes do not run game browser matrices', () => {
  const selected = plan(['src/features/catan/Play.test.tsx']);
  assert.deepEqual(selected.unitTests, ['src/features/catan/Play.test.tsx']);
  assert.deepEqual(selected.browserSpecs, []);
  assert.equal(selected.uiBaseline, false);
});
test('shared geometry checks cross-game public and match contracts', () => {
  const selected = plan(['src/components/GameUI/GameAppShell/index.module.less']);
  assert.equal(selected.unitTests.includes('src/components/GameUI/GameAppShell/index.test.tsx'), true);
  assert.deepEqual(selected.browserSpecs, ['e2e/game-public-pages.spec.ts', 'e2e/game-session-terminal.spec.ts', 'e2e/game-ui-contract.spec.ts']);
  assert.deepEqual(selected.productionSpecs, [...productionSpecs].sort());
});
test('multiple game and share changes take the union without duplicate specs', () => {
  const selected = plan(['src/features/catan/Play.tsx', 'src/features/quoridor/Play.tsx', 'src/features/game-core/result-share/themes.ts']);
  assert.deepEqual(selected.scopes, ['game:catan', 'game:quoridor', 'share']);
  assert.equal(new Set(selected.browserSpecs).size, selected.browserSpecs.length);
});
test('deleted game source keeps the old game test scope', () => {
  assert.deepEqual(plan(['src/features/catan/Deleted.tsx']).unitTests, ['src/features/catan/Play.test.tsx']);
});
test('new registered games pick up their own regression prefix', () => {
  assert.deepEqual(plan(['src/features/newgame/pages/Play.tsx']).browserSpecs, ['e2e/newgame-motion.spec.ts']);
});
test('games without their own spec fall back to the shared game contract', () => {
  const selected = planChanges(['src/features/emptygame/pages/Play.tsx'], { ...options, games: [...options.games, 'emptygame'] });
  assert.deepEqual(selected.browserSpecs, ['e2e/game-ui-contract.spec.ts']);
});
test('global and unknown files fall back to the complete baseline', () => {
  for (const file of ['pnpm-lock.yaml', 'vite.config.ts', 'src/styles/global.less', 'src/api/generated/types.ts', 'src/features/home/model/gameCatalog.ts', 'src/new-feature.ts']) {
    const selected = plan([file]);
    assert.equal(selected.unitAll, true, file);
    assert.equal(selected.lintAll, true, file);
    assert.deepEqual(selected.browserSpecs, [...browserSpecs].sort(), file);
  }
});
test('e2e helpers and deletions expand coverage, individual specs stay targeted', () => {
  assert.equal(plan(['e2e/helpers/deleted.ts']).unitAll, true);
  assert.deepEqual(plan(['e2e/catan-motion.spec.ts']).browserSpecs, ['e2e/catan-motion.spec.ts']);
});
test('missing configured regressions are errors, never a silent skip', () => {
  assert.throws(() => planChanges(['vite.config.ts'], { ...options, browserSpecs: ['e2e/missing.spec.ts'] }), /Missing regression/);
});
test('explicit full verification widens even documentation changes', () => {
  assert.equal(planChanges(['docs/README.md'], { ...options, full: true }).unitAll, true);
});
test('focused public styles select their page contracts without selecting battle-only specs', () => {
  const focusedScopes = [{ name: 'warchest-public', paths: ['src/features/warchest/styles/public-shell.css'], unitPrefixes: ['src/features/catan/'], browserSpecs: ['e2e/game-public-pages.spec.ts'], productionSpecs: ['e2e/quoridor-quiet-result.spec.ts'] }];
  const selected = planChanges(['src/features/warchest/styles/public-shell.css'], { ...options, focusedScopes, games: [...options.games, 'warchest'] });
  assert.deepEqual(selected.scopes, ['warchest-public']);
  assert.deepEqual(selected.browserSpecs, ['e2e/game-public-pages.spec.ts']);
  assert.deepEqual(selected.productionSpecs, ['e2e/quoridor-quiet-result.spec.ts']);
  assert.equal(selected.build, true);
  const mixed = planChanges(['src/features/warchest/styles/public-shell.css', 'src/features/catan/Play.tsx'], { ...options, focusedScopes });
  assert.equal(mixed.browserSpecs.includes('e2e/catan-motion.spec.ts'), true);
});
test('repository configuration resolves real sharing and newly registered game scopes', () => {
  const selected = planForRoot(process.cwd(), ['src/features/game-core/result-share/ResultStandings.module.less']);
  assert.equal(selected.unitTests.length > 0, true);
  assert.deepEqual(selected.browserSpecs, ['e2e/result-share-visual.spec.ts']);
  const full = planForRoot(process.cwd(), ['vite.config.ts']);
  assert.equal(full.browserSpecs.includes('e2e/result-share-visual.spec.ts'), true);
});
test('main push builds the checked out source before publishing', () => {
  const workflow = readFileSync('.github/workflows/deploy.yml', 'utf8');
  assert.match(workflow, /push:\s*\n\s*branches: \[main\]/);
  assert.match(workflow, /run: pnpm install --frozen-lockfile/);
  assert.match(workflow, /run: pnpm build/);
  assert.ok(workflow.indexOf('run: pnpm build') < workflow.indexOf('ossutil sync'));
  assert.doesNotMatch(workflow, /release_tag|gh release download|pnpm (?:lint|test)|playwright/);
  assert.match(workflow, /cancel-in-progress: false/);
  assert.match(workflow, /_releases\/\$\{GITHUB_SHA\}\/previous/);
});

test('game audio keeps shared contracts and covers Acquire, Yahtzee and Can’t Stop in production', () => {
  const selected = planForRoot(process.cwd(), ['src/components/GameUI/GameAudio/index.tsx',
    'public/game-sounds/cantstop/advance.wav', 'src/features/cantstop/pages/Play/index.tsx']);
  assert.deepEqual(selected.scopes, ['cantstop-play', 'game-audio']);
  for (const spec of ['e2e/game-ui-contract.spec.ts', 'e2e/game-public-pages.spec.ts', 'e2e/game-session-terminal.spec.ts']) {
    assert.equal(selected.browserSpecs.includes(spec), true, spec);
  }
  for (const spec of ['e2e/cantstop-audio.spec.ts', 'e2e/cantstop-player-layout.spec.ts', 'e2e/cantstop-game-feel.spec.ts',
    'e2e/cantstop-material.spec.ts', 'e2e/yahtzee-audio.spec.ts', 'e2e/acquire-play-motion.spec.ts', 'e2e/game-session-terminal.spec.ts']) {
    assert.equal(selected.productionSpecs.includes(spec), true, spec);
  }
  assert.equal(selected.browserSpecs.includes('e2e/cantstop-game-feel-live.spec.ts'), true);
  assert.equal(selected.productionSpecs.includes('e2e/game-ui-contract.spec.ts'), false, 'Developer-preview routes belong in development checks');
  for (const prefix of ['src/components/GameUI/GameAudio/', 'src/features/game-core/', 'src/features/cantstop/', 'src/features/yahtzee/']) {
    assert.equal(selected.unitTests.some(file => file.startsWith(prefix)), true, prefix);
  }
  assert.equal(selected.lintAll, false);
  assert.equal(selected.typecheck && selected.build && selected.uiBaseline, true);
});

test('focused audio and gameplay paths leave other shared scenes and unknown assets on their original gates', () => {
  const shared = planForRoot(process.cwd(), ['src/components/GameUI/GameAppShell/index.tsx']);
  assert.deepEqual(shared.scopes, ['shared']);
  assert.equal(shared.productionSpecs.includes('e2e/warchest-court.spec.ts'), true);
  const unknown = planForRoot(process.cwd(), ['public/unregistered-sounds/new.wav']);
  assert.equal(unknown.unitAll && unknown.lintAll, true);
  const room = planForRoot(process.cwd(), ['src/features/cantstop/pages/Room/index.tsx']);
  assert.deepEqual(room.scopes, ['game:cantstop']);
  assert.equal(room.browserSpecs.includes('e2e/cantstop-responsive.spec.ts'), true);
});

test('Can’t Stop result changes validate the actual standings in development and production', () => {
  const selected = planForRoot(process.cwd(), [
    'src/features/cantstop/pages/Results/index.tsx', 'src/features/cantstop/styles/result.css',
    'e2e/cantstop-result-layout.spec.ts',
  ]);
  assert.deepEqual(selected.scopes, ['browser-tests', 'cantstop-result']);
  assert.deepEqual(selected.browserSpecs, ['e2e/cantstop-result-layout.spec.ts']);
  assert.deepEqual(selected.productionSpecs, ['e2e/cantstop-result-layout.spec.ts']);
  assert.equal(selected.typecheck && selected.uiBaseline && selected.build, true);
  assert.equal(selected.unitTests.every(file => file.startsWith('src/features/cantstop/')), true);
  const mixed = planForRoot(process.cwd(), [
    'src/features/cantstop/styles/result.css', 'src/features/cantstop/pages/Room/index.tsx',
  ]);
  assert.equal(mixed.scopes.includes('game:cantstop'), true);
  assert.equal(mixed.browserSpecs.includes('e2e/cantstop-responsive.spec.ts'), true);
});
