import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { expectContainedFinalResult } from './helpers/final-result-frame';

const roomID = 'sixnimmt_layout';
const matchID = `${roomID}-r1`;
const human = { userID: '110', playerID: '110', displayName: '牧场玩家', avatar: '', seatIndex: 0, online: true, ai: false, ready: true };
const ai = { playerID: 'ai_2', displayName: '阿麦', avatar: '', seatIndex: 1, online: true, ai: true, ready: true };
const rows = [
  { index: 0, cards: [12, 18, 23], bullheads: 3 },
  { index: 1, cards: [30, 35, 39, 41, 44], bullheads: 12 },
  { index: 2, cards: [61, 64], bullheads: 2 },
  { index: 3, cards: [79, 84, 90], bullheads: 5 },
];

function gameSnapshot(status = 'selecting') {
  return {
    schemaVersion: 2, type: 'ROOM_SYNC', roomID, matchID, seq: 12,
    view: { sixnimmt: {
      playerId: human.playerID, ownerID: human.playerID, visibility: 'private',
      playerData: {
        [human.playerID]: { roundPenalty: 3, totalPenalty: 8, handCount: 10, takenCount: 2, locked: false },
        [ai.playerID]: { roundPenalty: 5, totalPenalty: 13, handCount: 10, takenCount: 4, locked: true },
      },
      privateData: { hand: [7, 24, 33, 46, 55, 68, 76, 88, 95, 103], legalCards: [7, 24, 33, 46, 55, 68, 76, 88, 95, 103] },
      roomData: {
        gameStatus: status, roundNo: 2, turnNo: 1, rows,
        lockedPlayerIDs: [ai.playerID],
        activityLog: [{ id: 1, roundNo: 1, turnNo: 10, kind: 'place', playerID: ai.playerID, card: 64, rowIndex: 2, penalty: 0, automationKind: 'ai', summary: '阿麦的 64 进入 C 行。' }],
        turnDeadline: new Date(Date.now() + 60_000).toISOString(), turnTimeoutMs: '60000',
        players: { [human.playerID]: human, [ai.playerID]: ai },
        playerOrder: [human.playerID, ai.playerID],
      },
    } },
  };
}

function revealingSnapshot() {
  const snapshot = gameSnapshot('revealing');
  return {
    ...snapshot,
    seq: 13,
    view: { sixnimmt: {
      ...snapshot.view.sixnimmt,
      roomData: {
        ...snapshot.view.sixnimmt.roomData,
        revealDeadline: new Date(Date.now() + 15_000).toISOString(),
        lastResolution: {
          resolutionID: 'round-2-turn-1',
          roundNo: 2,
          turnNo: 1,
          rowsBefore: rows,
          selections: [
            { playerID: human.playerID, card: 55 },
            { playerID: ai.playerID, card: 88, automationKind: 'ai' },
          ],
          placements: [],
          rowsAfter: rows,
          complete: false,
        },
      },
    } },
  };
}

function roomSnapshot() {
  return {
    schemaVersion: 2, type: 'MATCH_SYNC', roomID, matchID, seq: 3,
    ownerID: human.playerID, status: 'match', playerID: human.playerID,
    visibility: 'private', maxPlayers: 10,
    players: { [human.playerID]: human, [ai.playerID]: ai },
    playerOrder: [human.playerID, ai.playerID],
  };
}

async function mockProfile(page: Page) {
  await page.route('**/pam-api/platform/auth/profile', route => route.fulfill({ json: {
    status_code: 0, message: 'ok', data: { user_id: human.userID, display_name: human.displayName, avatar: '', email: 'bull@example.com' },
  } }));
}

async function mockPublicData(page: Page) {
  await mockProfile(page);
  await page.route('**/pam-api/platform/rooms?**', route => route.fulfill({ json: { status_code: 0, message: 'ok', data: { rooms: [] } } }));
  await page.route('**/pam-api/platform/history/stats?**', route => route.fulfill({ json: { status_code: 0, message: 'ok', data: { totalGames: 8, wins: 3, winRate: .375, avgScore: 24.5 } } }));
  await page.route('**/pam-api/platform/rankings?**', route => route.fulfill({ json: { status_code: 0, message: 'ok', data: { gameType: 'sixnimmt', entries: [], page: { limit: 20, offset: 0, hasMore: false, total: 0 } } } }));
  await page.route('**/pam-api/platform/history/games?**', route => route.fulfill({ json: { status_code: 0, message: 'ok', data: { games: [], page: { limit: 20, offset: 0, hasMore: false, total: 0 } } } }));
}

async function mockSession(page: Page, snapshot: ReturnType<typeof gameSnapshot>
  | ReturnType<typeof revealingSnapshot>
  | ReturnType<typeof roomSnapshot> = gameSnapshot()) {
  const commands: string[] = [];
  let sendSnapshot: (next: unknown) => void = () => {};
  await mockProfile(page);
  await page.route(`**/pam-api/platform/rooms/${roomID}?**`, route => route.fulfill({ json: {
    status_code: 0, message: 'ok', data: {
      roomID, gameType: 'sixnimmt', status: snapshot.type === 'MATCH_SYNC' ? 'match' : 'playing', visibility: 'private',
      ownerUserID: human.userID, ownerPlayerID: human.playerID, maxPlayers: 10, playerCount: 2,
      currentMatchID: matchID, currentMatchStatus: 'running', nextRoundNo: 2,
      createdAt: '2026-10-27T00:00:00Z', updatedAt: '2026-10-27T00:00:00Z', turnTimeoutSeconds: 60,
      players: [human, ai], metrics: { sixnimmt: { maxPenalty: 13, targetPenalty: 66, progressCurrent: 13, progressTotal: 66 } },
    },
  } }));
  await page.routeWebSocket('**/ws?**', socket => {
    sendSnapshot = next => socket.send(JSON.stringify(next));
    sendSnapshot(snapshot);
    socket.onMessage(message => commands.push(String(message)));
  });
  return { commands, publish: (next: unknown) => sendSnapshot(next) };
}

async function expectNoOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

async function capture(page: Page, testInfo: TestInfo, name: string) {
  await page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true });
}

test('Six Nimmt public pages follow the shared responsive frame', async ({ page }, testInfo) => {
  test.setTimeout(180_000);
  await mockPublicData(page);
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 360, height: 800 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/game/sixnimmt', { waitUntil: 'commit' });
    const hero = page.locator(
      '.sn-hero, [data-game-mobile-lobby-hero]',
    );
    await expect(hero).toBeVisible();
    await expect(page.getByRole('button', { name: /创建房间/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /分享游戏/ })).toBeVisible();
    if (viewport.width <= 390) {
      const heroBox = await hero.boundingBox();
      expect(heroBox?.height ?? 0).toBeGreaterThanOrEqual(210);
      expect(heroBox?.height ?? 0).toBeLessThanOrEqual(230);
    }
    await expectNoOverflow(page);
    await capture(page, testInfo, `lobby-${viewport.width}x${viewport.height}`);

    await page.goto('/game/sixnimmt/guide', { waitUntil: 'commit' });
    await expect(page.getByRole('heading', { name:'一人一张，同时亮相。' })).toBeVisible();
    await expectNoOverflow(page);

    await page.goto('/game/sixnimmt/rankings', { waitUntil: 'commit' });
    await expect(page.locator('[data-game-mobile-rank-panel]')).toBeVisible();
    await expect(page.getByRole('tab',{name:'平均名次',exact:true})).toBeVisible();
    await expectNoOverflow(page);
  }
});

test('Six Nimmt mobile room keeps ten seats and ready dock in view', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockSession(page, roomSnapshot());
  await page.goto(`/game/sixnimmt/match?roomID=${roomID}`);
  await expect(page.locator('[data-game-room-heading]')).toBeVisible();
  await expect(page.locator('[data-game-shell-header]')).toHaveCount(0);

  await expect(page.locator('[data-game-shell-platform-home]')).toBeHidden();
  await expect(page.locator('[data-game-shell-profile]')).toBeHidden();
  await expect(page.locator('[data-game-mobile-room-seat]')).toHaveCount(10);
  const dock = await page.locator('[data-game-mobile-room-dock]').boundingBox();
  expect(dock).not.toBeNull();
  expect(dock!.height).toBeLessThanOrEqual(115);
  expect(dock!.y + dock!.height).toBeLessThanOrEqual(844);
  await expectNoOverflow(page);
  await capture(page, testInfo, 'mobile-room');
});

test('Six Nimmt mobile locks one selected card atomically', async ({ page }, testInfo) => {
  const pageErrors: Error[] = [];
  page.on('pageerror', error => pageErrors.push(error));
  await page.setViewportSize({ width: 390, height: 844 });
  const { commands } = await mockSession(page);
  await page.goto(`/game/sixnimmt/match?roomID=${roomID}`);
  await expect(page.getByTestId('sixnimmt-play')).toBeVisible();
  const topbar = page.locator('[data-game-mobile-topbar]');
  const countdown = topbar.getByRole('timer');
  const score = topbar.getByRole('button', { name: '打开记分板' });
  const rules = topbar.getByRole('button', { name: '玩法速查' });
  await expect(topbar).toBeVisible();
  await expect(topbar.getByRole('button', { name: '对局菜单' })).toHaveCount(0);
  await expect(page.locator('.sn-game-header')).toBeHidden();
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 360, height: 800 },
    { width: 320, height: 700 },
  ]) {
    await page.setViewportSize(viewport);
    const [topbarBox, countdownBox, scoreBox, rulesBox,
      countdownTextBox, scoreIconBox, rulesIconBox,
      scoreStyle, rulesStyle] = await Promise.all([
        topbar.boundingBox(),
        countdown.boundingBox(),
        score.boundingBox(),
        rules.boundingBox(),
        countdown.evaluate(element => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const box = range.getBoundingClientRect();
          return { height: box.height, y: box.y };
        }),
        score.locator('svg').boundingBox(),
        rules.locator('svg').boundingBox(),
        score.evaluate(element => ({
          backgroundColor: getComputedStyle(element).backgroundColor,
          borderWidth: getComputedStyle(element).borderWidth,
        })),
        rules.evaluate(element => ({
          backgroundColor: getComputedStyle(element).backgroundColor,
          borderWidth: getComputedStyle(element).borderWidth,
        })),
      ]);
    expect(topbarBox).not.toBeNull();
    expect(countdownBox).not.toBeNull();
    expect(scoreBox).not.toBeNull();
    expect(rulesBox).not.toBeNull();
    expect(scoreIconBox).not.toBeNull();
    expect(rulesIconBox).not.toBeNull();
    expect(scoreStyle).toEqual({
      backgroundColor: 'rgba(0, 0, 0, 0)',
      borderWidth: '0px',
    });
    expect(rulesStyle).toEqual(scoreStyle);
    expect(countdownBox!.height).toBe(24);
    expect(scoreBox).toMatchObject({ width: 44, height: 44 });
    expect(rulesBox).toMatchObject({ width: 44, height: 44 });
    expect(scoreIconBox).toMatchObject({ width: 22, height: 22 });
    expect(rulesIconBox).toMatchObject({ width: 22, height: 22 });
    expect(Math.abs(countdownTextBox.y + countdownTextBox.height / 2
      - (countdownBox!.y + countdownBox!.height / 2))).toBeLessThanOrEqual(1);
    const centers = [countdownBox!, scoreIconBox!, rulesIconBox!]
      .map(box => box.y + box.height / 2);
    expect(Math.max(...centers) - Math.min(...centers)).toBeLessThanOrEqual(1);
    const rightInset = await topbar.evaluate(element => Number.parseFloat(getComputedStyle(element).paddingRight));
    expect(Math.abs(scoreBox!.x + scoreBox!.width
      - (topbarBox!.x + topbarBox!.width - rightInset))).toBeLessThanOrEqual(1);
    await expectNoOverflow(page);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: '选择手牌 55' }).click();
  await page.getByRole('button', { name: /锁定 55/ }).click();
  await expect.poll(() => commands.filter(command => command.includes('"game_lock_card"')).length).toBe(1);
  expect(commands.find(command => command.includes('"game_lock_card"'))).toContain('"card":55');
  const dock = await page.locator('.sn-mobile-dock').boundingBox();
  expect(dock).not.toBeNull();
  expect(dock!.y + dock!.height).toBeLessThanOrEqual(844);
  await expectNoOverflow(page);
  await capture(page, testInfo, 'mobile-play');
  expect(pageErrors).toEqual([]);
});

test('Six Nimmt reveal queue holds every played card until the next snapshot', async ({ page }, testInfo) => {
  const pageErrors: Error[] = [];
  page.on('pageerror', error => pageErrors.push(error));
  await page.setViewportSize({ width: 390, height: 844 });
  const { publish } = await mockSession(page, revealingSnapshot());
  await page.goto(`/game/sixnimmt/match?roomID=${roomID}`);
  const queue = page.getByRole('region', { name: '公开入列顺序' });
  await expect(queue).toBeVisible();
  for (const value of ['55', '88', human.displayName, ai.displayName]) {
    await expect(queue.getByText(value, { exact: true })).toBeVisible();
  }
  await expect(page.getByRole('dialog')).toHaveCount(0);
  for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 700 }]) {
    await page.setViewportSize(viewport);
    await expect(queue).toBeInViewport();
    await expect(page.locator('.sn-mobile-dock')).toBeInViewport();
    await expectNoOverflow(page);
    await capture(page, testInfo, `reveal-${viewport.width}x${viewport.height}`);
  }
  const nextTurn = gameSnapshot('selecting');
  nextTurn.seq = 14;
  nextTurn.view.sixnimmt.roomData.turnNo = 2;
  publish(nextTurn);
  await expect(page.getByTestId('sixnimmt-play')).toBeVisible();
  await expect(page.locator('.sn-mobile-dock')).toContainText('选择1张手牌');
  expect(pageErrors).toEqual([]);
});

test('Six Nimmt mobile results omit the game topbar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockSession(page, gameSnapshot('end'));
  await page.goto(`/game/sixnimmt/match?roomID=${roomID}`);

  await expect(page.locator('.sn-results')).toBeVisible();
  await expectContainedFinalResult(page, 4);
  await expect(page.locator('[data-game-result-topbar]')).toBeHidden();
  await expect(page.locator('[data-game-mobile-topbar]')).toHaveCount(0);
  await expect(page.locator('[data-game-final-result-action="view"]')).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator('[data-game-result-topbar]')).toBeVisible();
});

test('Six Nimmt round results can return from the final table', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockSession(page, gameSnapshot('roundEnd'));
  await page.goto(`/game/sixnimmt/match?roomID=${roomID}`);

  await expect(page.locator('.sn-results')).toBeVisible();
  await expect(page.getByTestId('sixnimmt-round-summary')).toBeVisible();
  await expectContainedFinalResult(page, 3);
  await page.getByRole('button', { name: '查看本局牌桌' }).click();
  await expect(page.getByTestId('sixnimmt-play')).toBeVisible();

  const returnToResults = page.getByRole('button', {
    name: '返回小结',
  });
  await expect(returnToResults).toBeVisible();
  await returnToResults.click();
  await expect(page.locator('.sn-results')).toBeVisible();
});
