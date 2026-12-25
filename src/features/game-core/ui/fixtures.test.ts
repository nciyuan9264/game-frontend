import { describe, it, expect } from 'vitest';
import fixtures from '@/features/dev-preview/game-ui-fixtures.json';
import { gameCatalog } from '@/features/home/model/gameCatalog';
const modules = import.meta.glob<{ parseServerMessage?: (value: string) => unknown }>('/src/features/*/model/session.ts', { eager: true });
const wc = import.meta.glob<{ parseServerMessage?: (value: string) => unknown }>('/src/features/warchest/session.ts', { eager: true });
describe('real engine layout fixtures', () => {
  it('covers exactly the registered game catalog', () => {
    expect(Object.keys(fixtures).sort()).toEqual(gameCatalog.map(game => game.key).sort());
  });
  for (const [game, value] of Object.entries(fixtures)) {
    const parser = (modules[`/src/features/${game}/model/session.ts`] ?? wc[`/src/features/${game}/session.ts`])?.parseServerMessage;
    it(game + ' parses its production engine view', () => {
      expect(parser, `${game} must expose a production parser`).toBeTypeOf('function');
      expect(parser?.(JSON.stringify(value))).toBeDefined();
    });
  }
});
