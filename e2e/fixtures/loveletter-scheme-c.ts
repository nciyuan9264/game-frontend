import { expect, type Page, type WebSocketRoute } from '@playwright/test';
export const roomID = 'loveletter_layout';
const matchID = `${roomID}-r1`;
export const human = {
  userID: '110',
  playerID: '110',
  displayName: '执笔人',
  avatar: '',
  seatIndex: 0,
  online: true,
  ai: false,
  ready: true,
};
export const ai = {
  playerID: 'ai_2',
  displayName: '静候者',
  avatar: '',
  seatIndex: 1,
  online: true,
  ai: true,
  ready: true,
};

export function gameSnapshot(status = 'play') {
  return {
    schemaVersion: 2,
    type: 'ROOM_SYNC',
    roomID,
    matchID,
    seq: 12,
    view: {
      loveletter: {
        playerId: human.playerID,
        ownerID: human.playerID,
        visibility: 'private',
        playerData: {
          [human.playerID]: {
            favors: 1,
            alive: true,
            protected: false,
            spyUsed: false,
            handCount: 2,
            discards: [{ cardID: 'spy-1', rank: 0 }],
          },
          [ai.playerID]: {
            favors: 0,
            alive: true,
            protected: false,
            spyUsed: false,
            handCount: 1,
            discards: [{ cardID: 'handmaid-1', rank: 4 }],
          },
        },
        privateData: {
          hand: [
            { cardID: 'guard-1', rank: 1 },
            { cardID: 'princess-1', rank: 9 },
          ],
          legalCardIDs: ['guard-1', 'princess-1'],
          legalTargets: {
            'guard-1': [ai.playerID],
            'princess-1': [],
          },
          guardGuessRanks: [0, 2, 3, 4, 5, 6, 7, 8, 9],
        },
        roomData: {
          currentPlayer: human.playerID,
          gameStatus: status,
          roundNo: 2,
          goal: 6,
          deckCount: 12,
          reserveCount: 1,
          burnCards: [
            { cardID: 'priest-1', rank: 2 },
            { cardID: 'baron-1', rank: 3 },
            { cardID: 'prince-1', rank: 5 },
          ],
          activityLog: [{
            id: 1,
            roundNo: 2,
            kind: 'play',
            playerID: ai.playerID,
            cardRank: 4,
            automatic: false,
            private: false,
            summary: '打出侍女并获得保护。',
          }],
          lastData: {
            id: 1,
            roundNo: 2,
            kind: 'play',
            playerID: ai.playerID,
            cardRank: 4,
            automatic: false,
            private: false,
            summary: '打出侍女并获得保护。',
          },
          turnDeadline: new Date(Date.now() + 60_000).toISOString(),
          turnTimeoutMs: '60000',
          players: {
            [human.playerID]: human,
            [ai.playerID]: ai,
          },
          playerOrder: [human.playerID, ai.playerID],
        },
      },
    },
  };
}


export async function letterSession(page: Page, snapshot = gameSnapshot()) {
  const commands: string[] = [];
  let socket: WebSocketRoute | undefined;
  await page.route('**/pam-api/platform/auth/profile', route => route.fulfill({json:{status_code:0,data:{user_id:human.userID,display_name:human.displayName,email:'letter@example.com',avatar:''}}}));
  await page.route(`**/pam-api/platform/rooms/${roomID}?**`, route => route.fulfill({json:{status_code:0,data:{roomID,gameType:'loveletter',status:'playing',visibility:'private',ownerUserID:human.userID,ownerPlayerID:human.playerID,maxPlayers:6,playerCount:2,currentMatchID:matchID,currentMatchStatus:'running',nextRoundNo:2,createdAt:'2026-10-27T00:00:00Z',updatedAt:'2026-10-27T00:00:00Z',players:Object.values(snapshot.view.loveletter.roomData.players),metrics:{loveletter:{currentRound:2,maxFavor:1,targetFavor:6,progressCurrent:1,progressTotal:6}}}}}));
  await page.routeWebSocket('**/ws?**', route => { socket = route; route.send(JSON.stringify(snapshot)); route.onMessage(message => commands.push(String(message))); });
  await page.goto(`/game/loveletter/match?roomID=${roomID}`);
  await expect(page.getByTestId('loveletter-play')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return { commands, send: (next: typeof snapshot) => { if (!socket) throw Error('session not connected'); socket.send(JSON.stringify(next)); } };
}
