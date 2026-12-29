import type {Page} from '@playwright/test';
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
async function mockProfile(page: Page) {
  await page.route('**/pam-api/platform/auth/acquisition-survey*', route=>route.fulfill({json:{status_code:0,message:'ok',data:{completed:true,options:[]}}}));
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

export async function mockPublicData(page: Page) {
  await mockProfile(page);
  await page.route('**/pam-api/platform/rooms?**', route => route.fulfill({
    json: {
      status_code: 0,
      message: 'ok',
      data: {
        rooms: [{
          roomID: '1026_140000',
          gameType: 'warchest',
          status: 'match',
          visibility: 'public',
          ownerUserID: '220',
          ownerPlayerID: '220',
          maxPlayers: 2,
          playerCount: 1,
          currentMatchID: '1026_140000-r1',
          currentMatchStatus: 'preparing',
          nextRoundNo: 1,
          createdAt: '2026-10-26T00:00:00Z',
          updatedAt: '2026-10-26T00:00:00Z',
          turnTimeoutSeconds: 90,
          players: [{ ...human, userID: '220', playerID: '220', displayName: 'Elias' }],
          metrics: {
            warchest: {
              maxControlledLocations: 2,
              progressCurrent: 2,
              progressTotal: 6,
            },
          },
        }],
      },
    },
  }));
  await page.route('**/pam-api/platform/history/stats?**', route => route.fulfill({
    json: {
      status_code: 0,
      message: 'ok',
      data: { totalGames: 12, wins: 7, winRate: 7 / 12, avgScore: 4.3 },
    },
  }));
  await page.route('**/pam-api/platform/history/games?**', route => route.fulfill({
    json: {
      status_code: 0,
      message: 'ok',
      data: { games: [], total: 0 },
    },
  }));
  await page.route('**/pam-api/platform/rankings?**', route => route.fulfill({
    json: {
      status_code: 0,
      message: 'ok',
      data: {
        gameType: 'warchest',
        entries: [0, 1, 2].map(index => ({
          userID: String(index + 1),
          playerID: `commander-${index + 1}`,
          displayName: `指挥官 ${index + 1}`,
          totalGames: 20 - index,
          metric: { warchest: { wins: 12 - index, winRate: .6 - index * .05 } },
        })),
      },
    },
  }));
}

