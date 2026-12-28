import type { Page, WebSocketRoute } from '@playwright/test';
import type { ResultCardResp, WarChestRoomView } from '../../src/api/generated/game-platform';
const roomID = 'warchest_layout';
const matchID = `${roomID}-r1`;
const profileAvatar = 'data:image/png;base64,'
  + 'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFElEQVR4nGP4z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==';
const human = {
  userID: '110',
  playerID: '110',
  displayName: '北境来风',
  avatar: '',
  seatIndex: 0,
  online: true,
  ai: false,
  ready: true,
};
const ai = {
  playerID: 'ai_2',
  displayName: '渡鸦',
  avatar: '',
  seatIndex: 1,
  online: true,
  ai: true,
  ready: true,
};

export function gameSnapshot() {
  return {
    schemaVersion: 2,
    type: 'ROOM_SYNC',
    roomID,
    matchID,
    seq: 12,
    view: {
      warchest: {
        playerId: human.playerID,
        ownerID: human.playerID,
        visibility: 'private',
        playerData: {
          [human.playerID]: {
            side: 'oak',
            roster: ['sword', 'pike', 'crossbow', 'light'],
            controlledLocations: 3,
            bagCount: 4,
            handCount: 3,
            supply: { sword: 2, pike: 2, crossbow: 2, light: 1 },
            discard: [{ coinID: 'oak-light-2', unitType: 'light', faceUp: true }],
            lost: {},
          },
          [ai.playerID]: {
            side: 'falcon',
            roster: ['archer', 'cavalry', 'lancer', 'scout'],
            controlledLocations: 2,
            bagCount: 5,
            handCount: 3,
            supply: { archer: 2, cavalry: 2, lancer: 2, scout: 3 },
            discard: [{ coinID: 'falcon-hidden', faceUp: false }],
            lost: {},
          },
        },
        privateData: {
          hand: [
            { coinID: 'oak-sword-1', unitType: 'sword', faceUp: true },
            { coinID: 'oak-pike-1', unitType: 'pike', faceUp: true },
            { coinID: 'oak-royal', unitType: 'royal', faceUp: true },
          ],
          bagCounts: { sword: 1, pike: 1, crossbow: 1, light: 1 },
        },
        roomData: {
          board: [
            { unitID: 'oak-sword', unitType: 'sword', side: 'oak', cell: '-1,1', coinCount: 2 },
            { unitID: 'oak-light', unitType: 'light', side: 'oak', cell: '-1,2', coinCount: 1 },
            { unitID: 'oak-crossbow', unitType: 'crossbow', side: 'oak', cell: '1,1', coinCount: 1 },
            { unitID: 'falcon-archer', unitType: 'archer', side: 'falcon', cell: '1,-1', coinCount: 1 },
            { unitID: 'falcon-cavalry', unitType: 'cavalry', side: 'falcon', cell: '-1,0', coinCount: 1 },
            { unitID: 'falcon-lancer', unitType: 'lancer', side: 'falcon', cell: '2,-2', coinCount: 1 },
          ],
          controls: [
            { cell: '-2,3', side: 'oak' },
            { cell: '1,2', side: 'oak' },
            { cell: '-3,2', side: 'oak' },
            { cell: '-1,-2', side: 'falcon' },
            { cell: '2,-3', side: 'falcon' },
          ],
          currentPlayer: human.playerID,
          currentSide: 'oak',
          initiativePlayer: human.playerID,
          initiativeSide: 'oak',
          roundNo: 4,
          gameStatus: 'playing',
          legalActions: [
            { actionID: 'action-pass', action: 'pass', coinID: 'oak-sword-1' },
            {
              actionID: 'action-move',
              action: 'move',
              coinID: 'oak-sword-1',
              actorUnitID: 'oak-sword',
              from: '-1,1',
              to: '0,1',
              path: ['0,1'],
            },
          ],
          activityLog: [{
            id: 8,
            roundNo: 4,
            playerID: ai.playerID,
            side: 'falcon',
            action: 'control',
            unitType: 'cavalry',
            to: '-2,0',
            automatic: false,
            summary: '骑兵控制 D3 据点',
          }],
          lastData: {
            id: 8,
            roundNo: 4,
            playerID: ai.playerID,
            side: 'falcon',
            action: 'control',
            automatic: false,
            summary: '骑兵控制 D3 据点',
          },
          players: { [human.playerID]: human, [ai.playerID]: ai },
          playerOrder: [human.playerID, ai.playerID],
          turnDeadline: new Date(Date.now() + 90_000).toISOString(),
          turnTimeoutMs: '90000',
        },
      },
    },
  };
}

async function mockProfile(page: Page) {
  await page.route('**/pam-api/platform/auth/acquisition-survey*', route => route.fulfill({
    json: {status_code: 0, message: 'ok', data: {completed: true, source: 'other', options: []}},
    headers: {'access-control-allow-origin': new URL(process.env.REGRESSION_FRONTEND_URL || 'http://127.0.0.1:4173').origin, 'access-control-allow-credentials': 'true'},
  }));
  await page.route('**/pam-api/platform/auth/profile', route => route.fulfill({
    json: {
      status_code: 0,
      message: 'ok',
      data: {
        user_id: human.userID,
        display_name: human.displayName,
        avatar: profileAvatar,
      },
    },
  }));
}

export async function mockSession(page: Page, initialSnapshot: unknown = gameSnapshot(), withTransport=true) {
  const commands: string[] = [];
  let transport: WebSocketRoute | undefined;
  let currentSnapshot = initialSnapshot as { view: { warchest: WarChestRoomView } };
  await mockProfile(page);
  await page.route(`**/pam-api/platform/history/matches/${matchID}/result-card?**`, route => {
    const view = currentSnapshot.view.warchest, result = view.result;
    if (!result) return route.fulfill({ status: 404, json: { status_code: 404, message: '对局尚未结束，战绩尚未生成', data: null } });
    const response: ResultCardResp = {
      status_code: 200,
      message: 'ok',
      data: {
        game_type: 'warchest',
        started_at: '2026-10-26T00:00:00Z',
        ended_at: '2026-10-26T00:18:00Z',
        duration_seconds: 1080,
        players: view.roomData.playerOrder.map((id, index) => {
          const player = view.roomData.players[id];
          return { display_name: player.displayName, seat_index: player.seatIndex ?? index, is_ai: player.ai ?? false,
            final_score: result.controlledLocations[id] ?? view.playerData[id]?.controlledLocations ?? 0,
            final_stocks: 0, final_rank: id === result.winnerID ? 1 : 2, is_winner: id === result.winnerID,
            game_role: view.playerData[id]?.side, is_self: id === view.playerId };
        }),
      },
    };
    return route.fulfill({ json: response });
  });
  await page.route(`**/pam-api/platform/rooms/${roomID}?**`, route => route.fulfill({
    json: {
      status_code: 0,
      message: 'ok',
      data: {
        roomID,
        gameType: 'warchest',
        status: 'playing',
        visibility: 'private',
        ownerUserID: human.userID,
        ownerPlayerID: human.playerID,
        maxPlayers: 2,
        playerCount: 2,
        currentMatchID: matchID,
        currentMatchStatus: 'running',
        nextRoundNo: 2,
        createdAt: '2026-10-26T00:00:00Z',
        updatedAt: '2026-10-26T00:00:00Z',
        turnTimeoutSeconds: 90,
        players: [human, ai],
        metrics: {
          warchest: { maxControlledLocations: 3, progressCurrent: 3, progressTotal: 6 },
        },
      },
    },
  }));
  if(withTransport)await page.routeWebSocket('**/ws?**', socket => {
    transport = socket;
    socket.send(JSON.stringify(initialSnapshot));
    socket.onMessage(message => commands.push(String(message)));
  });
  return { commands, send: (snapshot: unknown) => { currentSnapshot = snapshot as typeof currentSnapshot; transport!.send(JSON.stringify(snapshot)); } };
}

