import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gameCatalog } from '@/features/home/model/gameCatalog';

const liveGameEntries = gameCatalog.map(game => (game.key === 'forsale' || game.key === 'goldminer' || game.key === 'cascadia')
  ? `../../../features/${game.key}/pages/Play.tsx`
  : game.key === 'warchest'
    ? '../../../features/warchest/pages/Battle/index.tsx'
    : `../../../features/${game.key}/pages/Play/index.tsx`);

const directResignEntries = [
  '../../../features/hex/pages/Play/index.tsx',
  '../../../features/hive/pages/Play/index.tsx',
  '../../../features/onitama/pages/Play/index.tsx',
  '../../../features/othello/pages/Play/index.tsx',
  '../../../features/quoridor/pages/Play/index.tsx',
  '../../../features/yinsh/pages/Play/index.tsx',
] as const;

describe('live game shared topbar contract', () => {
  it.each(liveGameEntries)('%s uses the shared topbar', entry => {
    const source = readFileSync(new URL(entry, import.meta.url), 'utf8');

    expect(source).toMatch(/from ['"]@\/components\/GameUI\/Game(?:Mobile|Match)Topbar['"]/);
    expect(source).toMatch(/<Game(?:Mobile|Match)Topbar\b/);
  });

  it.each(liveGameEntries)('%s omits inactive countdown placeholders', entry => {
    const source = readFileSync(new URL(entry, import.meta.url), 'utf8');
    const start = source.search(/<Game(?:Mobile|Match)Topbar\b/);
    expect(start).toBeGreaterThanOrEqual(0);
    const content = source.indexOf('data-game-play-content', start);
    const usage = source.slice(start, content < 0 ? undefined : content);
    expect(usage).not.toMatch(/['"]--['"]/);
  });

  it.each(directResignEntries)('%s exposes resign directly without a menu', entry => {
    const source = readFileSync(new URL(entry, import.meta.url), 'utf8');

    expect(source).not.toContain('MoreHorizontal');
    expect(source).not.toContain("setPanel('menu')");
    expect(source).not.toContain("panel === 'menu'");
    expect(source).toMatch(/(?:aria-label="认输"|label:\s*['"]认输['"])/);
    expect(source).toContain("setPanel('resign')");
    expect(source).toContain('确认认输');
  });
});
