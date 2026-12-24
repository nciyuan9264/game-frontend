import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';

type View = { roomData: Record<string, unknown>; playerData: Record<string, unknown>; result?: unknown };
const profile = { user_id: 'preview-player', display_name: '回归玩家', email: 'qa@gamebus.invalid', roles: ['player'], avatar: '' };
function azulViews(): View[] {
  const ids = ['preview-player', 'preview-rival'];
  const players = Object.fromEntries(ids.map((id, seatIndex) => [id, { playerID: id, userID: id, displayName: seatIndex ? '同桌工匠' : '回归玩家', seatIndex, ready: true }]));
  return [false, true].map(ended => ({
    roomData: { gameStatus: ended ? 'end' : 'drafting', currentPlayer: ids[0], nextStarter: ids[0], round: 1, turnNumber: 1,
      factories: ended ? [[], [], [], [], []] : [[0, 0, 1, 2], [0, 2, 3, 4], [1, 1, 3, 4], [0, 1, 4, 4], [2, 2, 3, 3]],
      center: [], firstAvailable: true, bagCount: 80, legalMoves: [], roundResults: {}, activityLog: [], players, playerOrder: ids },
    playerData: Object.fromEntries(ids.map(id => [id, { score: ended ? 63 : 0, lines: Array.from({ length: 5 }, () => ({ color: -1, count: 0 })), wall: Array.from({ length: 5 }, () => Array(5).fill(false)), floor: [] }])),
    result: ended ? { scores: { [ids[0]]: 63, [ids[1]]: 52 }, ranks: { [ids[0]]: 1, [ids[1]]: 2 }, winnerIDs: [ids[0]] } : undefined,
  }));
}

export async function installSixGameReplay(page: Page, gameType: string, scene = 'play') {
  const views = gameType === 'azul' ? azulViews() : (() => {
    const fixtures = JSON.parse(readFileSync(new URL(`../../src/features/dev-preview/${gameType}-fixtures.json`, import.meta.url), 'utf8')) as Record<string, View>;
    const first = structuredClone(fixtures[scene] ?? fixtures.play);
    if (scene === 'waiting') first.roomData.gameStatus = 'waiting';
    if (scene === 'resolve_wonder') { first.roomData.gameStatus = 'resolve_wonder'; first.roomData.pendingOptions = (first.roomData.board as Array<{ cardID: string }>).filter(slot => slot.cardID).slice(0, 2).map(slot => slot.cardID); }
    return [first, fixtures.result];
  })();
  const players = ['preview-player', 'preview-rival'].map((id, seatIndex) => ({ id: String(seatIndex + 1), gameID: '1', userID: id, playerID: id, displayName: seatIndex ? '同桌玩家' : '回归玩家', seatIndex, isAI: false, finalStocks: 0, isWinner: !seatIndex, createdAt: '2026-12-24T12:00:00Z' }));
  const game = { id: '1', gameType, roomID: `REPLAY-${gameType.toUpperCase()}`, maxPlayers: 5, startedAt: '2026-12-24T12:00:00Z', endedAt: '2026-12-24T12:05:00Z', durationSeconds: 300, endReason: 'aborted', createdAt: '2026-12-24T12:00:00Z', updatedAt: '2026-12-24T12:05:00Z', players };
  await page.route('**/pam-api/platform/**', async route => {
    const path = new URL(route.request().url()).pathname;
    let data: unknown = {};
    if (path.endsWith('/auth/profile')) data = profile;
    else if (path.endsWith('/auth/acquisition-survey')) data = { completed: true, options: [] };
    else if (path.endsWith('/snapshots')) data = { snapshots: views.map((view, index) => ({ [gameType]: { seq: index - 1, totalEvents: 1, roomData: view.roomData, playersData: view.playerData, result: view.result } })), totalSnapshots: 2, totalEvents: 1, page: { limit: 20, offset: 0, total: 2, hasMore: false, nextOffset: 2 } };
    else if (path.includes('/history/games/')) data = { game, players, events: [] };
    await route.fulfill({ json: { status_code: 0, message: 'ok', data } });
  });
}
