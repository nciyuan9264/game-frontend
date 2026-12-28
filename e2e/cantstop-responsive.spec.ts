import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { ResultCardResp } from '../src/api/generated/game-platform';
import { expectMobileFinalResultLayout } from './helpers';

const roomID = 'cantstop_vfw7hms8fza5';
const matchID = `${roomID}-r1`;
const avatarURL = 'https://cdn.example.com/cantstop-avatar.png';
const human = {
  userID: 'cantstop-mobile',
  playerID: 'cantstop-mobile',
  displayName: 'N次元',
  avatar: '',
  seatIndex: 0,
  online: true,
  ai: false,
  ready: true,
};
const ai = {
  userID: '',
  playerID: 'ai_2',
  displayName: '阿橙',
  avatar: '',
  seatIndex: 1,
  online: true,
  ai: true,
  ready: true,
};

async function mockPublic(page: Page) {
  await page.route('**/pam-api/platform/auth/acquisition-survey*', route => route.fulfill({
    json: { status_code: 0, message: 'ok', data: { completed: true, options: [] } },
  }));
  await page.route('**/pam-api/platform/auth/profile', route => route.fulfill({
    json: {
      status_code: 0,
      message: 'ok',
      data: {
        user_id: 'cantstop-mobile',
        display_name: '登山玩家',
        avatar: avatarURL,
      },
    },
  }));
  await page.route(avatarURL, route => route.fulfill({
    contentType: 'image/png',
    body: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64',
    ),
  }));
  await page.route('**/pam-api/platform/rooms?**', route => route.fulfill({
    json: { status_code: 0, message: 'ok', data: { rooms: [] } },
  }));
  await page.route('**/pam-api/platform/history/stats?**', route => route.fulfill({
    json: {
      status_code: 0,
      message: 'ok',
      data: { totalGames: 6, wins: 2, winRate: 0.333, avgScore: 2.4 },
    },
  }));
  await page.route('**/pam-api/platform/rankings?**', route => route.fulfill({
    json: {
      status_code: 0,
      message: 'ok',
      data: {
        gameType: 'cantstop',
        entries: [{
          userID: human.userID,
          playerID: human.playerID,
          displayName: human.displayName,
          avatar: avatarURL,
          totalGames: 1,
          metric: { cantstop: { wins: 0, winRate: 0 } },
        }],
        page: { limit: 20, offset: 0, hasMore: false, total: 1 },
      },
    },
  }));
}

function matchSnapshot() {
  return {
    schemaVersion: 2,
    type: 'MATCH_SYNC',
    roomID,
    matchID,
    seq: '5',
    ownerID: human.playerID,
    status: 'match',
    playerID: human.playerID,
    visibility: 'public',
    maxPlayers: 4,
    players: {
      [human.playerID]: human,
      [ai.playerID]: ai,
    },
    playerOrder: [human.playerID, ai.playerID],
  };
}

async function mockMatchRoom(page: Page) {
  await mockPublic(page);
  await page.route(`**/pam-api/platform/rooms/${roomID}?**`, route => route.fulfill({
    json: {
      status_code: 0,
      message: 'ok',
      data: {
        roomID,
        gameType: 'cantstop',
        status: 'match',
        visibility: 'public',
        ownerUserID: human.userID,
        ownerPlayerID: human.playerID,
        maxPlayers: 4,
        playerCount: 2,
        currentMatchID: matchID,
        currentMatchStatus: 'preparing',
        nextRoundNo: 1,
        createdAt: '2026-10-28T00:00:00Z',
        updatedAt: '2026-10-28T00:00:00Z',
        turnTimeoutSeconds: 60,
        players: [human, ai],
        metrics: {
          cantstop: { maxClaimedColumns: 0, progressCurrent: 0, progressTotal: 3 },
        },
      },
    },
  }));
  await page.routeWebSocket('**/ws?**', socket => {
    socket.send(JSON.stringify(matchSnapshot()));
  });
}

function gameSnapshot(status: 'choose' | 'end' = 'choose') {
  const lastAction = {
    id: 1,
    kind: 'roll',
    playerID: human.playerID,
    dice: [5, 2, 2, 1],
    columns: [],
    gain: 0,
    turnNumber: 1,
    rollNumber: 1,
    automatic: false,
    summary: '',
  };
  return {
    schemaVersion: 2,
    type: 'ROOM_SYNC',
    roomID,
    matchID,
    seq: '12',
    view: {
      cantstop: {
        playerId: human.playerID,
        ownerID: human.playerID,
        visibility: 'private',
        playerData: {
          [human.playerID]: {
            savedProgress: {},
            claimedColumns: status === 'end' ? [2, 3, 4] : [],
            savedStepCount: status === 'end' ? 18 : 0,
            busts: 0,
          },
          [ai.playerID]: {
            savedProgress: {},
            claimedColumns: [],
            savedStepCount: 0,
            busts: 0,
          },
        },
        roomData: {
          gameStatus: status,
          currentPlayer: human.playerID,
          nextPlayer: ai.playerID,
          turnNumber: 1,
          rollNumber: 1,
          dice: [5, 2, 2, 1],
          pairingOptions: [
            {
              actionID: 'pair-7-3',
              pairingIndex: 0,
              variantIndex: 0,
              sums: [7, 3],
              diceIndexes: [0, 1, 2, 3],
              advances: { 7: 1, 3: 1 },
              runnerPositions: { 7: 1, 3: 1 },
              stepCount: 2,
            },
            {
              actionID: 'pair-6-4',
              pairingIndex: 1,
              variantIndex: 0,
              sums: [6, 4],
              diceIndexes: [0, 3, 1, 2],
              advances: { 6: 1, 4: 1 },
              runnerPositions: { 6: 1, 4: 1 },
              stepCount: 2,
            },
          ],
          runners: {},
          claimedBy: {},
          activityLog: [lastAction],
          lastAction,
          bustRisk: 0.18,
          turnGain: 0,
          lostGain: 0,
          turnDeadline: new Date(Date.now() + 60_000).toISOString(),
          turnTimeoutMs: '60000',
          players: {
            [human.playerID]: human,
            [ai.playerID]: ai,
          },
          playerOrder: [human.playerID, ai.playerID],
        },
        result: status === 'end' ? {
          winnerID: human.playerID,
          claimedColumns: [2, 3, 4],
          turnCount: 12,
          rollCount: 31,
          bustCounts: { [human.playerID]: 0, [ai.playerID]: 2 },
          reason: '占领三条路线，比赛结束。',
        } : undefined,
      },
    },
  };
}

async function mockGameSession(page: Page, snapshot = gameSnapshot()) {
  const commands: string[] = [];
  await mockPublic(page);
  await page.route(`**/pam-api/platform/history/matches/${matchID}/result-card?**`, route => {
    const view = snapshot.view.cantstop, result = view.result;
    if (!result) return route.fulfill({ status: 404, json: { status_code: 404, message: '对局尚未结束，战绩尚未生成', data: null } });
    const response: ResultCardResp = {
      status_code: 200,
      message: 'ok',
      data: {
        game_type: 'cantstop',
        started_at: '2026-10-28T00:00:00Z',
        ended_at: '2026-10-28T00:18:00Z',
        duration_seconds: 1080,
        players: view.roomData.playerOrder.map(id => {
          const player = view.roomData.players[id];
          return { display_name: player.displayName, seat_index: player.seatIndex, is_ai: player.ai,
            final_score: view.playerData[id]?.claimedColumns.length ?? 0,
            final_stocks: 0, final_rank: id === result.winnerID ? 1 : 2,
            is_winner: id === result.winnerID, is_self: id === view.playerId };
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
        gameType: 'cantstop',
        status: 'playing',
        visibility: 'private',
        ownerUserID: human.userID,
        ownerPlayerID: human.playerID,
        maxPlayers: 4,
        playerCount: 2,
        currentMatchID: matchID,
        currentMatchStatus: 'running',
        nextRoundNo: 1,
        createdAt: '2026-10-28T00:00:00Z',
        updatedAt: '2026-10-28T00:00:00Z',
        turnTimeoutSeconds: 60,
        players: [human, ai],
        metrics: {
          cantstop: { maxClaimedColumns: 0, progressCurrent: 0, progressTotal: 3 },
        },
      },
    },
  }));
  await page.routeWebSocket('**/ws?**', socket => {
    socket.send(JSON.stringify(snapshot));
    socket.onMessage(message => commands.push(String(message)));
  });
  return commands;
}

const expectNoOverflow = async (page: Page) => {
  await expect.poll(() => page.evaluate(() =>
    document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
};

const capture = async (page: Page, info: TestInfo, name: string) =>
  page.screenshot({ path: info.outputPath(`${name}.png`), fullPage: true });

test('Cant Stop mobile lobby uses the Acquire scale and spacing',
  async ({ page }, info) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await mockPublic(page);
    await page.goto('/game/cantstop');
    await expect(page.getByRole('heading', { name: /再高一点/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /创建房间/ })).toBeVisible();
    const geometry = await page.evaluate(() => {
      const rect = (selector: string) =>
        document.querySelector(selector)?.getBoundingClientRect();
      const heroMedia = document.querySelector(
        '[data-game-mobile-lobby-hero] img',
      );
      return {
        contentPaddingLeft: getComputedStyle(document.querySelector('.cs-content')!)
          .paddingLeft,
        heroMedia: heroMedia?.getBoundingClientRect(),
        hero: rect('[data-game-mobile-lobby-hero]'),
        facts: rect('[data-game-mobile-lobby-facts]'),
        browser: rect('[data-game-mobile-lobby-browser]'),
        join: rect('[data-game-mobile-lobby-join]'),
        navTop: rect('.cs-mobile-nav')?.top ?? window.innerHeight,
      };
    });
    expect(geometry.contentPaddingLeft).toBe('14px');
    expect(Math.abs((geometry.heroMedia?.x ?? 0) - 15)).toBeLessThanOrEqual(1);
    expect(Math.abs((geometry.heroMedia?.width ?? 0) - 360)).toBeLessThanOrEqual(1);
    expect(geometry.hero).toMatchObject({ x: 14, width: 362 });
    expect(geometry.facts).toMatchObject({ x: 14, width: 362 });
    expect(geometry.browser).toMatchObject({ x: 14, width: 362 });
    expect(geometry.join).toMatchObject({ x: 14, width: 362 });
    expect(geometry.join?.y ?? 0).toBeGreaterThan(
      (geometry.browser?.y ?? 0) + (geometry.browser?.height ?? 0),
    );
    await expectNoOverflow(page);
    await capture(page, info, 'lobby-mobile');
  });

test('Cant Stop mobile room follows the Acquire preparation layout',
  async ({ page }, info) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await mockMatchRoom(page);
    await page.goto(`/game/cantstop/match?roomID=${roomID}`);
    await expect(page.locator('.cs-room-page')).toBeVisible();
    await expect(page.locator('[data-game-shell-header]')).toBeVisible();
    await expect(page.locator('[data-game-brand]')).toBeVisible();
    await expect(page.locator('[data-game-shell-platform-home]')).toBeHidden();
    await expect(page.locator('[data-game-shell-profile]')).toBeHidden();
    await expect(page.getByRole('heading', { name: roomID })).toBeVisible();
    await expect(page.locator('[data-game-mobile-room-seat]')).toHaveCount(4);

    const geometry = await page.locator('[data-game-mobile-room-seats]')
      .evaluate(element => {
      const seat = element.querySelector<HTMLElement>(
        '[data-game-mobile-room-seat]',
      );
      const style = getComputedStyle(element);
      const columns = style.gridTemplateColumns.split(' ').filter(Boolean);
      const brand = document.querySelector<HTMLElement>('.cs-brand, .cs-brand-link');
      const seatBox = seat?.getBoundingClientRect();
      const content = document.querySelector<HTMLElement>('.cs-content');
      const room = document.querySelector<HTMLElement>('[data-game-room-mobile]');
      const heading = document.querySelector<HTMLElement>(
        '[data-game-room-heading]',
      );
      const table = document.querySelector<HTMLElement>(
        '[data-game-mobile-room-table]',
      );
      const dock = document.querySelector<HTMLElement>(
        '[data-game-mobile-room-dock]',
      );
      return {
        brandGap: brand ? getComputedStyle(brand).columnGap : '',
        columns: columns.length,
        contentPaddingLeft: content ? getComputedStyle(content).paddingLeft : '',
        room: room?.getBoundingClientRect(),
        heading: heading?.getBoundingClientRect(),
        table: table?.getBoundingClientRect(),
        dock: dock?.getBoundingClientRect(),
        dockPosition: dock ? getComputedStyle(dock).position : '',
        seatWidth: seatBox?.width ?? 0,
        seatHeight: seatBox?.height ?? 0,
      };
    });
    expect(geometry.brandGap).toBe('8px');
    expect(geometry.columns).toBe(2);
    expect(Number.parseFloat(geometry.contentPaddingLeft)).toBeGreaterThan(0);
    expect(geometry.room).not.toBeUndefined();
    expect(geometry.heading).not.toBeUndefined();
    expect(geometry.table).not.toBeUndefined();
    expect(geometry.dock).not.toBeUndefined();
    expect(Math.abs(
      (geometry.heading?.x ?? 0) - (geometry.table?.x ?? 0),
    )).toBeLessThanOrEqual(1);
    expect(Math.abs(
      (geometry.heading?.width ?? 0) - (geometry.table?.width ?? 0),
    )).toBeLessThanOrEqual(1);
    expect(geometry.dockPosition).toBe('static');
    expect(geometry.seatWidth).toBeGreaterThan(150);
    expect(geometry.seatHeight).toBeGreaterThanOrEqual(112);
    expect(geometry.seatHeight).toBeLessThanOrEqual(140);
    await expectNoOverflow(page);
    await capture(page, info, 'room-mobile');
  });

test('Cant Stop leaderboard shows the current user avatar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockPublic(page);
  await page.goto('/game/cantstop/rankings');

  const rankings = page.locator('[data-game-mobile-rank-panel]');
  await expect(rankings.getByText(human.displayName)).toBeVisible();
  const avatar = rankings.locator(`img[src="${avatarURL}"]`);
  await expect(avatar).toHaveAttribute('src', avatarURL);
  await expect(avatar).toBeVisible();
});

test('Cant Stop mobile choose phase keeps pairing controls visible',
  async ({ page }, info) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const commands = await mockGameSession(page);
    await page.goto(`/game/cantstop/match?roomID=${roomID}`);

    await expect(page.getByTestId('cantstop-play')).toBeVisible();
    await expect(page.locator('[data-game-mobile-topbar]')).toBeVisible();
    await expect(page.locator('.cs-game-header')).toBeHidden();
    await expect(page.locator('.cs-play-dice')).toBeVisible();
    await expect(page.locator('.cs-pairings button')).toHaveCount(2);
    await expect(page.getByRole('button', { name: '配对 1：7 和 3' })).toBeVisible();
    await expect(page.getByRole('button', { name: '查看攀登日志' })).toBeVisible();

    const mobileTopbar = page.locator('[data-game-mobile-topbar]');
    const timer = mobileTopbar.locator('[data-game-turn-countdown]');
    const rules = mobileTopbar.getByRole('button', { name: '规则速览' });
    const menu = mobileTopbar.getByRole('button', { name: '牌桌菜单' });
    const [timerBox, rulesBox, menuBox, timerStyle] = await Promise.all([
      timer.boundingBox(),
      rules.boundingBox(),
      menu.boundingBox(),
      timer.evaluate(element => ({
        borderRadius: getComputedStyle(element).borderRadius,
        borderWidth: getComputedStyle(element).borderWidth,
      })),
    ]);
    expect(timerBox?.height).toBe(24);
    expect(rulesBox).toMatchObject({ width: 44, height: 44 });
    expect(menuBox).toMatchObject({ width: 44, height: 44 });
    expect(timerStyle).toEqual({ borderRadius: '6px', borderWidth: '1px' });
    await capture(page, info, 'topbar-mobile');

    const dockAdvance = page.getByTestId('cantstop-advance');
    await expect(dockAdvance).toBeDisabled();
    await page.getByRole('button', { name: '配对 1：7 和 3' }).click();
    await expect(dockAdvance).toBeEnabled();
    await dockAdvance.click();
    await expect.poll(() => commands.some(command =>
      command.includes('"game_advance"')
      && command.includes('"actionID":"pair-7-3"'))).toBe(true);

    await page.getByRole('button', { name: '查看攀登日志' }).click();
    await expect(page.getByRole('dialog', { name: '回合记录' })).toBeVisible();
    await expectNoOverflow(page);
    await capture(page, info, 'choose-mobile');
  });

test('Cant Stop mobile final result uses the shared layout', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockGameSession(page, gameSnapshot('end'));
  await page.goto(`/game/cantstop/match?roomID=${roomID}`);

  await expectMobileFinalResultLayout(page);
  await page.setViewportSize({ width: 320, height: 700 });
  await expectMobileFinalResultLayout(page);
});
