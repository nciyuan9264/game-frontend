import type { Page } from '@playwright/test';
import type { CascadiaRoomView } from '../../src/api/generated/game-platform';

export async function connectCascadia(page: Page, views: CascadiaRoomView[], engine: string) {
  page.on('websocket', socket => socket.on('framereceived', frame => {
    const message = JSON.parse(String(frame.payload)) as { view?: { cascadia?: CascadiaRoomView } };
    const view = message.view?.cascadia;
    if (view && ['playing', 'end'].includes(view.roomData.gameStatus) && views.at(-1)?.roomData.completedTurns !== view.roomData.completedTurns) views.push(view);
  }));
  await page.addInitScript(({ engine }) => {
    const Native = window.WebSocket;
    window.WebSocket = class extends Native {
      constructor(raw: string | URL, protocols?: string | string[]) {
        const original = new URL(String(raw), location.href); const url = new URL(engine);
        for (const key of ['roomID', 'matchID']) url.searchParams.set(key, original.searchParams.get(key) ?? '');
        url.searchParams.set('scene', 'room-ai'); super(url, protocols);
      }
    };
  }, { engine });
  const profile = { user_id: 'preview-player', display_name: '预览玩家', email: 'player@gamebus.online', avatar: '', roles: ['player'] };
  const room = { roomID: 'PREVIEW-CASCADIA', gameType: 'cascadia', status: 'match', visibility: 'public', ownerUserID: 'preview-player', ownerPlayerID: 'preview-player', maxPlayers: 4, playerCount: 1, currentMatchID: 'preview-cascadia-r1', currentMatchStatus: 'preparing', nextRoundNo: 2, createdAt: '2026-12-31T00:00:00Z', updatedAt: '2026-12-31T00:00:00Z', players: [{ userID: 'preview-player', playerID: 'preview-player', displayName: '预览玩家', online: true, ready: true, ai: false, seatIndex: 0 }], metrics: { cascadia: { progressCurrent: 0, progressTotal: 80 } } };
  await page.route('**/pam-api/**', async route => {
    const url = new URL(route.request().url()); const path = url.pathname.replace(/^\/pam-api/, '');
    const final = views.at(-1); const players = final?.roomData.playerOrder.map((id, seat) => ({ id: String(seat + 1), gameID: '1001', userID: final.roomData.players[id].userID || '', playerID: id, displayName: final.roomData.players[id].displayName, seatIndex: seat, isAI: final.roomData.players[id].ai, finalScore: final.playerData[id].score.total, finalRank: final.result?.ranks[id] ?? 0, finalStocks: 0, isWinner: final.result?.winnerIDs.includes(id) ?? false, createdAt: '2026-12-31T00:00:00Z' })) ?? [];
    const game = { id: '1001', roomID: room.roomID, gameType: 'cascadia', startedAt: '2026-12-31T00:00:00Z', endedAt: '2026-12-31T00:30:00Z', durationSeconds: 1800, status: 'ended', maxPlayers: 4, players };
    const snapshots = views.map((view, index) => ({ cascadia: { seq: index - 1, totalEvents: views.length - 1, roomData: view.roomData, playersData: view.playerData, result: view.result, ...(index > 0 ? { currentEvent: { seq: index - 1, playerID: view.roomData.activityLog.at(-1)?.playerID ?? 'preview-player', cmdType: 'game_commit_turn', payloadJSON: JSON.stringify(view.roomData.activityLog.at(-1)?.move) } } : {}) } }));
    let data: unknown = {};
    if (path === '/platform/auth/profile' || path === '/platform/auth/refresh') data = profile;
    else if (path === '/platform/auth/acquisition-survey') data = { completed: true, options: [] };
    else if (path.endsWith('/result-card')) data = { game_type: 'cascadia', started_at: game.startedAt, ended_at: game.endedAt, duration_seconds: 1800, players: players.map(player => ({ display_name: player.displayName, seat_index: player.seatIndex, is_ai: player.isAI, final_score: player.finalScore, final_rank: player.finalRank, final_stocks: 0, is_winner: player.isWinner, is_self: player.playerID === 'preview-player' })) };
    else if (path === '/platform/rooms' && route.request().method() === 'GET') data = { rooms: [room] };
    else if (path.endsWith('/matches')) data = { room, matchID: 'preview-cascadia-r2', roundNo: 2 };
    else if (path.startsWith('/platform/rooms')) data = room;
    else if (path.endsWith('/snapshots')) { const offset = Number(url.searchParams.get('offset') ?? 0), limit = Number(url.searchParams.get('limit') ?? 20); data = { snapshots: snapshots.slice(offset, offset + limit), totalEvents: views.length - 1, totalSnapshots: views.length, page: { offset, limit, total: views.length, hasMore: offset + limit < views.length } }; }
    else if (path.endsWith('/snapshot')) data = snapshots[Number(url.searchParams.get('seq') ?? -1) + 1];
    else if (/\/platform\/history\/games\/\d+/.test(path)) data = { game, players, events: [] };
    else if (path === '/platform/history/games') data = { games: [game], page: { offset: 0, limit: 20, total: 1, hasMore: false } };
    else if (path.endsWith('/stats')) data = { totalGames: 1, wins: 0, winRate: 0, avgScore: 0, gamesByRole: {}, winsByRole: {} };
    else if (path.endsWith('/leaderboard')) data = { entries: [], page: { offset: 0, limit: 20, total: 0, hasMore: false } };
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ status_code: 200, message: 'ok', data }) });
  });
}
