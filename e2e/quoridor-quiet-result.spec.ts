import { expect, test, type Page, type TestInfo } from '@playwright/test';

test.describe.configure({ mode: 'parallel' });

const roomID = 'quoridor_layout';
const matchID = `${roomID}-r1`;
const human = {
  userID: '110',
  playerID: '110',
  displayName: '寻路棋手',
  avatar: '',
  seatIndex: 0,
  online: true,
  ai: false,
  ready: true,
};
const ai = {
  playerID: 'ai_2',
  displayName: '曲径',
  avatar: '',
  seatIndex: 1,
  online: true,
  ai: true,
  ready: true,
};

function gameSnapshot(gameStatus: 'playing' | 'end' = 'playing') {
  const ended = gameStatus === 'end';
  return {
    schemaVersion: 2,
    type: 'ROOM_SYNC',
    roomID,
    matchID,
    seq: 12,
    view: {
      quoridor: {
        playerId: human.playerID,
        ownerID: human.playerID,
        visibility: 'private',
        playerData: {
          [human.playerID]: {
            side: 'south',
            wallsRemaining: 8,
            distanceToGoal: 7,
          },
          [ai.playerID]: {
            side: 'north',
            wallsRemaining: 8,
            distanceToGoal: 7,
          },
        },
        result: ended ? {
          winnerID: human.playerID,
          winnerSide: 'south',
          reason: '率先抵达目标行',
          turnCount: 18,
          placedWallCount: 4,
        } : undefined,
        roomData: {
          pawns: {
            south: { row: ended ? 0 : 7, column: 4 },
            north: { row: 1, column: 4 },
          },
          walls: [
            {
              row: 5,
              column: 3,
              orientation: 'h',
              side: 'south',
            },
            {
              row: 2,
              column: 4,
              orientation: 'v',
              side: 'north',
            },
            {
              row: 4,
              column: 1,
              orientation: 'v',
              side: 'south',
            },
            {
              row: 3,
              column: 6,
              orientation: 'h',
              side: 'north',
            },
          ],
          wallStock: { south: 8, north: 8 },
          currentPlayer: human.playerID,
          currentSide: 'south',
          southPlayerID: human.playerID,
          northPlayerID: ai.playerID,
          firstPlayerID: human.playerID,
          roundNo: 1,
          gameStatus,
          legalMoves: [
            { row: 6, column: 4 },
            { row: 7, column: 3 },
            { row: 7, column: 5 },
          ],
          wallOptions: [
            {
              row: 3,
              column: 3,
              orientation: 'h',
              legal: true,
            },
            {
              row: 3,
              column: 3,
              orientation: 'v',
              legal: true,
            },
            {
              row: 5,
              column: 3,
              orientation: 'h',
              legal: false,
              reasonCode: 'overlap',
            },
          ],
          referencePaths: {
            south: [
              { row: 7, column: 4 },
              { row: 6, column: 4 },
              { row: 5, column: 4 },
              { row: 4, column: 4 },
              { row: 3, column: 4 },
              { row: 2, column: 4 },
              { row: 1, column: 4 },
              { row: 0, column: 4 },
            ],
            north: [
              { row: 1, column: 4 },
              { row: 2, column: 4 },
              { row: 3, column: 4 },
              { row: 4, column: 4 },
              { row: 5, column: 4 },
              { row: 6, column: 4 },
              { row: 7, column: 4 },
              { row: 8, column: 4 },
            ],
          },
          moveLog: [
            {
              id: 1,
              kind: 'move',
              playerID: human.playerID,
              side: 'south',
              from: { row: 8, column: 4 },
              to: { row: 7, column: 4 },
              automatic: false,
            },
            {
              id: 2,
              kind: 'move',
              playerID: ai.playerID,
              side: 'north',
              from: { row: 0, column: 4 },
              to: { row: 1, column: 4 },
              automatic: false,
            },
          ],
          lastAction: {
            id: 2,
            kind: 'move',
            playerID: ai.playerID,
            side: 'north',
            from: { row: 0, column: 4 },
            to: { row: 1, column: 4 },
            automatic: false,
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

async function mockProfile(page: Page) {
  await page.route('**/pam-api/platform/auth/profile', route => route.fulfill({
    json: {
      status_code: 0,
      message: 'ok',
      data: {
        user_id: human.userID,
        display_name: human.displayName,
        avatar: '',
      },
    },
  }));
}

async function mockSession(
  page: Page,
  snapshot: ReturnType<typeof gameSnapshot> = gameSnapshot(),
) {
  const commands: string[] = [];
  await mockProfile(page);
  await page.route(`**/pam-api/platform/rooms/${roomID}?**`, route =>
    route.fulfill({
      json: {
        status_code: 0,
        message: 'ok',
        data: {
          roomID,
          gameType: 'quoridor',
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
          players: [human, ai],
          metrics: {
            quoridor: { turnCount: 2 },
          },
        },
      },
    }));
  await page.route(
    `**/pam-api/platform/history/matches/${matchID}/result-card?**`,
    route => route.fulfill({
      json: {
        status_code: 200,
        message: 'ok',
        data: {
          game_type: 'quoridor',
          started_at: '2026-10-26T00:00:00Z',
          ended_at: '2026-10-26T00:18:00Z',
          duration_seconds: 1080,
          players: [
            {
              display_name: human.displayName,
              seat_index: human.seatIndex,
              is_ai: false,
              final_score: 1,
              final_stocks: 8,
              final_rank: 1,
              is_winner: true,
              game_role: 'south',
              is_self: true,
            },
            {
              display_name: ai.displayName,
              seat_index: ai.seatIndex,
              is_ai: true,
              final_score: 0,
              final_stocks: 8,
              final_rank: 2,
              is_winner: false,
              game_role: 'north',
              is_self: false,
            },
          ],
        },
      },
    }),
  );
  await page.routeWebSocket('**/ws?**', socket => {
    let seq = snapshot.seq;
    socket.send(JSON.stringify(snapshot));
    socket.onMessage(message => {
      const command = String(message);
      commands.push(command);
      if (
        command.includes('"game_move_pawn"')
        || command.includes('"game_place_wall"')
      ) {
        socket.send(JSON.stringify({
          ...gameSnapshot(),
          seq: ++seq,
        }));
      }
    });
  });
  return commands;
}

async function capture(page: Page, testInfo: TestInfo, name: string) {
  await page.screenshot({
    path: testInfo.outputPath(`${name}.png`),
    fullPage: true,
  });
}

async function expectQuietResultLayout(page: Page) {
  const root = page.locator('[data-game-final-result]');
  const actions = root.locator('[data-game-final-result-actions]');
  const body = root.locator('[data-game-scroll-region="final-result-content"]');
  await expect(root).toHaveAttribute('data-game-final-result-variant', 'quiet');
  await expect(root.getByRole('button', { name: '分享战绩' })).toHaveCount(1);
  await expect(actions.locator('button')).toHaveCount(3);
  await expect(body.locator('button')).toHaveCount(0);
  await expect(actions).toHaveCSS('position', 'static');
  await expect(body).toHaveCSS('overflow-y', 'auto');
  const measurements = await root.evaluate(element => {
    const bounds = (node: Element) => { const r = node.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
    const actions = element.querySelector('[data-game-final-result-actions]')!;
    const region = element.querySelector('[data-game-scroll-region]')!;
    return {
      doc: { width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight },
      root: bounds(element), actions: bounds(actions), region: bounds(region),
      buttons: Array.from(actions.querySelectorAll('button')).map(bounds),
      outerScroll: element.scrollHeight - element.clientHeight,
    };
  });
  const viewport = page.viewportSize()!;
  expect(measurements.doc.width).toBeLessThanOrEqual(viewport.width + 1);
  expect(measurements.doc.height).toBeLessThanOrEqual(viewport.height + 1);
  expect(measurements.root.width).toBeLessThanOrEqual(720);
  expect(measurements.root.height).toBeLessThanOrEqual(Math.min(viewport.height, 1000));
  expect(measurements.outerScroll).toBeLessThanOrEqual(1);
  expect(measurements.region.y + measurements.region.height).toBeLessThanOrEqual(measurements.actions.y + 1);
  for (const button of measurements.buttons) {
    expect(button.height).toBeGreaterThanOrEqual(44);
    expect(button.y + button.height).toBeLessThanOrEqual(viewport.height + 1);
  }
  const before = await actions.boundingBox();
  await body.evaluate(element => { element.scrollTop = element.scrollHeight; });
  const after = await actions.boundingBox();
  for (const key of ['x', 'y', 'width', 'height'] as const) {
    expect(Math.abs(before![key] - after![key])).toBeLessThanOrEqual(1);
  }
  await body.evaluate(element => { element.scrollTop = 0; });
}

for (const [width, height] of [[320, 568], [333, 720], [360, 800], [390, 640], [390, 641], [390, 760], [390, 761], [390, 844], [700, 760], [767, 761], [768, 760], [1024, 768], [1440, 900], [1920, 1080], [2560, 1440]]) {
  test(`Quoridor quiet settlement keeps actions reachable at ${width}×${height}`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await mockSession(page, gameSnapshot('end'));
    await page.goto(`/game/quoridor/match?roomID=${roomID}`);
    await page.getByTestId('result-page').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await expectQuietResultLayout(page);
    await expect(page.getByText('抵达目标行', { exact: true })).toBeVisible();
    if (width === 333) {
      await expect(page.getByText('胜负取决于抵达顺序，不取决于余墙数量。', { exact: true }))
        .toBeInViewport({ ratio: 1 });
    }
    await capture(page, info, `quiet-${width}x${height}`);
  });
}

test('Quoridor quiet settlement shares and returns to the same action frame', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const snapshot = gameSnapshot('end');
  snapshot.view.quoridor.result!.reason = '北方认输，南方获胜。';
  await mockSession(page, snapshot);
  await page.goto(`/game/quoridor/match?roomID=${roomID}`);
  await expect(page.getByText('认输结束', { exact: true })).toBeVisible();
  const actions = page.locator('[data-game-final-result-actions]');
  const before = await actions.boundingBox();
  await page.getByRole('button', { name: '分享战绩' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  const after = await actions.boundingBox();
  for (const key of ['x', 'y', 'width', 'height'] as const) {
    expect(Math.abs(before![key] - after![key])).toBeLessThanOrEqual(1);
  }
  await expect(page.getByRole('button', { name: '分享战绩' })).toBeFocused();
});

test('Quoridor quiet settlement supports long names and 200 percent text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const snapshot = gameSnapshot('end');
  snapshot.view.quoridor.roomData.players[human.playerID].displayName = '寻找每一条通往彼岸的道路的棋手';
  await mockSession(page, snapshot);
  await page.goto(`/game/quoridor/match?roomID=${roomID}`);
  await page.getByTestId('result-page').waitFor();
  await page.evaluate(() => {
    const values = Array.from(document.querySelectorAll<HTMLElement>('[data-game-final-result] *'))
      .filter(node => !node.closest('[aria-hidden=true]') && node.tagName !== 'SVG')
      .map(node => ({ node, size: Number.parseFloat(getComputedStyle(node).fontSize) }));
    values.forEach(({ node, size }) => { if (size > 0) node.style.setProperty('font-size', `${size * 2}px`, 'important'); });
  });
  await expectQuietResultLayout(page);
  await expect(page.getByRole('button', { name: '再来一局' })).toBeInViewport();
});

test('Quoridor quiet settlement preserves its action frame while restarting', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockSession(page, gameSnapshot('end'));
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route(`**/pam-api/platform/rooms/${roomID}/matches`, async route => {
    await gate;
    await route.fulfill({ status: 503, json: { status_code: 503, message: '暂时无法创建下一局' } });
  });
  await page.goto(`/game/quoridor/match?roomID=${roomID}`);
  const actions = page.locator('[data-game-final-result-actions]');
  const restart = page.getByRole('button', { name: '再来一局' });
  await expect(restart).toBeEnabled();
  const before = await actions.boundingBox();
  await restart.click();
  try {
    await expect(restart).toHaveAttribute('aria-busy', 'true');
    await expect(restart).toBeDisabled();
    const pending = await actions.boundingBox();
    for (const key of ['x', 'y', 'width', 'height'] as const) {
      expect(Math.abs(before![key] - pending![key])).toBeLessThanOrEqual(1);
    }
  } finally {
    release();
  }
  await expect(restart).toBeEnabled();
  const after = await actions.boundingBox();
  for (const key of ['x', 'y', 'width', 'height'] as const) {
    expect(Math.abs(before![key] - after![key])).toBeLessThanOrEqual(1);
  }
});


test('Quoridor quiet settlement returns to its final board', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockSession(page, gameSnapshot('end'));
  await page.goto(`/game/quoridor/match?roomID=${roomID}`);
  await page.getByRole('button', { name: '回看棋盘' }).click();
  await expect(page.getByRole('group', { name: 'Quoridor 九乘九棋盘' })).toBeVisible();
  await page.getByRole('button', { name: '返回终局结算' }).click();
  await expect(page.locator('[data-game-final-result-variant="quiet"]')).toBeVisible();
});
