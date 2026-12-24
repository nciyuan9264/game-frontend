import { describe, expect, it, vi } from 'vitest';
import { GetSnapshot, type YahtzeeReplaySnapshot } from '@/api/generated/game-platform';
import fixtures from '@/features/dev-preview/yahtzee-fixtures.json';
import { getSnapshot } from '@/features/game-core/api/history';
vi.mock('@/api/generated/game-platform', () => ({ GetHistoryDetail: vi.fn(), GetLeaderboard: vi.fn(), GetSnapshot: vi.fn(), GetStats: vi.fn(), ListHistoryGames: vi.fn(), ListSnapshots: vi.fn() }));
describe('Yahtzee materialized replay API', () => {
  it('unwraps the typed Yahtzee frame and rejects a different game type', async () => {
    const frame = { seq: 1, totalEvents: 1, roomData: fixtures.roll.roomData, playersData: fixtures.roll.playerData } as unknown as YahtzeeReplaySnapshot;
    vi.mocked(GetSnapshot).mockResolvedValue({ status_code: 200, message: 'ok', data: { yahtzee: frame } });
    expect(await getSnapshot<YahtzeeReplaySnapshot>(1, 1, 'yahtzee')).toMatchObject({ seq: 1, roomData: fixtures.roll.roomData, playersData: fixtures.roll.playerData });
    await expect(getSnapshot(1, 1, 'catan')).rejects.toThrow('回放快照与游戏类型');
  });
});
