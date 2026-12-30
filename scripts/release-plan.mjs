import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';

export function listFiles(root, directory) {
  if (!existsSync(path.join(root, directory))) return [];
  return readdirSync(path.join(root, directory), { withFileTypes: true }).flatMap(entry => {
    const file = path.posix.join(directory, entry.name);
    return entry.isDirectory() ? listFiles(root, file) : [file];
  });
}

export function planChanges(changedFiles, { files, games, browserSpecs, productionSpecs, focusedScopes = [], packageOnlyTooling = false, full = false }) {
  const scopes = new Set();
  const unitPaths = new Set();
  const browser = new Set();
  const production = new Set();
  const tests = files.filter(file => /\.test\.(ts|tsx)$/.test(file));
  const e2e = files.filter(file => /^e2e\/[^/]+\.spec\.ts$/.test(file));
  const addTests = prefix => tests.filter(file => file.startsWith(prefix)).forEach(file => unitPaths.add(file));
  const addBrowser = (specs, target = browser) => specs.forEach(file => {
    if (!files.includes(file)) throw Error('Missing regression spec: ' + file);
    target.add(file);
  });
  const game = id => {
    scopes.add('game:' + id);
    addTests('src/features/' + id + '/');
    // Registered game prefixes include newly added tests, beyond the old release list.
    addBrowser(e2e.filter(file => file.startsWith('e2e/' + id + '-')));
    addBrowser(productionSpecs.filter(file => file.startsWith('e2e/' + id + '-')), production);
    if (!e2e.some(file => file.startsWith('e2e/' + id + '-'))) addBrowser(['e2e/game-ui-contract.spec.ts']);
  };
  for (const file of changedFiles) {
    if (file === 'package.json' && packageOnlyTooling) { scopes.add('tooling'); continue; }
    if (/^(?:docs\/|readme\.md$|AGENTS\.md$)|\.md$/.test(file)) { scopes.add('docs'); continue; }
    if (/^(?:scripts\/|\.github\/|\.githooks\/)/.test(file)) { scopes.add('tooling'); continue; }
    if (/\.test\.(ts|tsx)$/.test(file)) {
      scopes.add('unit-tests');
      if (files.includes(file)) unitPaths.add(file);
      else full = true;
      continue;
    }
    if (/^src\/features\/game-core\/result-share\//.test(file)) {
      scopes.add('share'); addTests('src/features/game-core/result-share/');
      addBrowser(['e2e/result-share-visual.spec.ts']); continue;
    }
    const focused = focusedScopes.filter(scope => scope.paths.some(prefix => file.startsWith(prefix)));
    if (focused.length) {
      for (const scope of focused) {
        scopes.add(scope.name);
        scope.unitPrefixes.forEach(addTests);
        addBrowser(scope.browserSpecs);
        addBrowser(scope.productionSpecs, production);
      }
      continue;
    }
    const id = file.match(/^src\/features\/([^/]+)\//)?.[1];
    if (games.includes(id)) { game(id); continue; }
    if (id === 'admin' || id === 'acquisition-survey') {
      scopes.add(id); addTests('src/features/' + id + '/');
      addBrowser([id === 'admin' ? 'e2e/admin.spec.ts' : 'e2e/public.spec.ts']); continue;
    }
    if (id === 'home' && !file.endsWith('/gameCatalog.ts')) {
      scopes.add('home'); addTests('src/features/home/'); addBrowser(['e2e/home-gallery.spec.ts']); continue;
    }
    if (/^src\/(?:components\/GameUI\/|features\/game-core\/)/.test(file)) {
      scopes.add('shared'); addTests('src/components/GameUI/'); addTests('src/features/game-core/');
      addBrowser(['e2e/game-ui-contract.spec.ts', 'e2e/game-public-pages.spec.ts', 'e2e/game-session-terminal.spec.ts']);
      addBrowser(productionSpecs, production); continue;
    }
    if (/^e2e\//.test(file)) {
      scopes.add('browser-tests');
      if (e2e.includes(file)) addBrowser([file]);
      else if (files.includes(file)) full = true; // Helpers can affect multiple suites.
      else full = true; // Deletions still require their consumers to be checked.
      if (productionSpecs.includes(file) && files.includes(file)) addBrowser([file], production);
      continue;
    }
    full = true; // Global styles, transport, registry, dependencies and unknown paths.
  }
  if (full) {
    scopes.add('full'); tests.forEach(file => unitPaths.add(file));
    addBrowser(browserSpecs); addBrowser(productionSpecs, production);
  }
  const runtime = [...scopes].some(scope => !['docs', 'tooling'].includes(scope));
  return {
    scopes: [...scopes].sort(), changedFiles: [...changedFiles].sort(),
    tooling: scopes.has('tooling') || full,
    lintFiles: changedFiles.filter(file => /\.(ts|tsx)$/.test(file) && files.includes(file)),
    lintAll: full, typecheck: runtime, uiBaseline: runtime && [...scopes].some(scope => !['docs', 'tooling', 'unit-tests', 'admin', 'acquisition-survey'].includes(scope)),
    unitTests: [...unitPaths].sort(), unitAll: full,
    browserSpecs: [...browser].sort(), productionSpecs: [...production].sort(),
    build: runtime && (scopes.has('share') || production.size > 0 || full),
  };
}

export function planForRoot(root, changedFiles, options = {}) {
  const config = JSON.parse(readFileSync(path.join(root, 'scripts/release-checks.json'), 'utf8'));
  const source = readFileSync(path.join(root, 'src/features/home/model/gameCatalog.ts'), 'utf8');
  const catalog = source.slice(source.indexOf('export const gameCatalog ='));
  const games = [...catalog.matchAll(/\bkey\s*:\s*['"]([^'"]+)['"]/g)].map(match => match[1]);
  return planChanges(changedFiles, { files: ['src', 'e2e', 'scripts'].flatMap(directory => listFiles(root, directory)), games, ...config, ...options });
}
