import { expect, test, type Page } from '@playwright/test';
import { expectMobileFinalResultLayout } from './helpers';
import { readFileSync } from 'node:fs';

const baseDeck: { cards: { n: number; sprint: number | null }[] } = JSON.parse(readFileSync(
  new URL('../src/features/fugitive/data/fugitive-base-deck.json', import.meta.url), 'utf8',
));
const engineStates: { fugitive: { key: string; view: ReturnType<typeof gameSnapshot> }[] } = JSON.parse(readFileSync(
  new URL('../src/features/dev-preview/game-ui-states.json', import.meta.url), 'utf8',
));

const roomID = 'fugitive_layout';
const matchID = `${roomID}-r1`;
const human = {
  userID: '110',
  playerID: '110',
  displayName: '午夜行者',
  avatar: '',
  seatIndex: 0,
  online: true,
  ai: false,
  ready: true,
  gameRole: 'fugitive',
};
const ai = {
  playerID: 'ai_2',
  displayName: 'Rook',
  avatar: '',
  seatIndex: 1,
  online: true,
  ai: true,
  ready: true,
  gameRole: 'marshal',
};
const avatarDataURL = 'data:image/png;base64,'
  + 'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFElEQVR4nGP4z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==';
const largeAvatar = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000"><rect width="1600" height="1000" fill="#7095ad"/><circle cx="800" cy="500" r="300" fill="#d4debe"/></svg>',
);

function gameSnapshot() {
  return {
    schemaVersion: 2,
    type: 'ROOM_SYNC',
    roomID,
    matchID,
    seq: 12,
    view: {
      fugitive: {
        playerId: human.playerID,
        ownerID: human.playerID,
        visibility: 'private',
        playerData: {
          [human.playerID]: { role: 'fugitive', handCount: 5 },
          [ai.playerID]: { role: 'marshal', handCount: 3 },
        },
        hand: [
          { number: 2, sprint: 2 },
          { number: 12, sprint: 2 },
          { number: 20, sprint: 2 },
          { number: 31, sprint: 1 },
          { number: 42, sprint: 0 },
        ],
        roomData: {
          currentPlayer: human.playerID,
          gameStatus: 'fugitiveAction',
          roundNo: 3,
          drawsRemaining: 0,
          highestRevealed: 0,
          hiddenHideoutCount: 2,
          openingHideoutsPlaced: 2,
          route: [
            {
              index: 0,
              revealed: true,
              sprintCount: 0,
              card: { number: 0, sprint: 0 },
              sprints: [],
            },
            {
              index: 1,
              revealed: false,
              sprintCount: 0,
              card: { number: 5, sprint: 1 },
              sprints: [],
            },
            {
              index: 2,
              revealed: false,
              sprintCount: 1,
              card: { number: 9, sprint: 1 },
              sprints: [{ number: 4, sprint: 2 }],
            },
          ],
          decks: [
            { deckIndex: 0, min: 4, max: 14, remaining: 5 },
            { deckIndex: 1, min: 15, max: 28, remaining: 10 },
            { deckIndex: 2, min: 29, max: 41, remaining: 12 },
          ],
          activityLog: [{
            id: 1,
            roundNo: 3,
            kind: 'draw',
            playerID: human.playerID,
            role: 'fugitive',
            deckIndex: 1,
            numbers: [20],
            sprintCount: 0,
            automatic: false,
            private: true,
          }],
          lastData: {
            id: 1,
            roundNo: 3,
            kind: 'draw',
            playerID: human.playerID,
            role: 'fugitive',
            deckIndex: 1,
            numbers: [20],
            sprintCount: 0,
            automatic: false,
            private: true,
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

function marshalSearchSnapshot() {
  const snapshot = gameSnapshot();
  const marshal = { ...human, gameRole: 'marshal' };
  const fugitive = { ...ai, gameRole: 'fugitive' };
  return {
    ...snapshot,
    seq: 13,
    view: {
      fugitive: {
        ...snapshot.view.fugitive,
        playerData: {
          [human.playerID]: { role: 'marshal', handCount: 2 },
          [ai.playerID]: { role: 'fugitive', handCount: 4 },
        },
        hand: [
          { number: 7, sprint: 1 },
          { number: 17, sprint: 2 },
        ],
        roomData: {
          ...snapshot.view.fugitive.roomData,
          currentPlayer: human.playerID,
          gameStatus: 'marshalSearch',
          roundNo: 1,
          route: [
            {
              index: 0,
              revealed: true,
              sprintCount: 0,
              card: { number: 0, sprint: 0 },
              sprints: [],
            },
            { index: 1, revealed: false, sprintCount: 0 },
            { index: 2, revealed: false, sprintCount: 1 },
          ],
          players: {
            [human.playerID]: marshal,
            [ai.playerID]: fugitive,
          },
        },
      },
    },
  };
}

function roomSnapshot() {
  return {
    schemaVersion: 2,
    type: 'MATCH_SYNC',
    roomID,
    matchID,
    seq: 3,
    ownerID: human.playerID,
    status: 'match',
    playerID: human.playerID,
    visibility: 'private',
    maxPlayers: 2,
    players: {
      [human.playerID]: human,
      [ai.playerID]: ai,
    },
    playerOrder: [human.playerID, ai.playerID],
  };
}

function endedSnapshot() {
  const snapshot = gameSnapshot();
  const action = snapshot.view.fugitive.roomData.activityLog[0];
  return {
    ...snapshot,
    view: {
      fugitive: {
        ...snapshot.view.fugitive,
        result: {
          winnerID: human.playerID,
          winnerRole: 'fugitive',
          reason: 'escaped',
          searches: 2,
        },
        roomData: {
          ...snapshot.view.fugitive.roomData,
          currentPlayer: '',
          gameStatus: 'end',
          activityLog: [
            { ...action, id: 2, playerID: ai.playerID, role: 'marshal', automatic: true },
            { ...action, id: 3, playerID: human.playerID, automatic: true },
          ],
        },
      },
    },
  };
}

function marshalEndedSnapshot() {
  const snapshot = endedSnapshot();
  const marshal = { ...human, gameRole: 'marshal' };
  const fugitive = { ...ai, gameRole: 'fugitive' };
  return {
    ...snapshot,
    view: {
      fugitive: {
        ...snapshot.view.fugitive,
        playerData: {
          [human.playerID]: { role: 'marshal', handCount: 2 },
          [ai.playerID]: { role: 'fugitive', handCount: 4 },
        },
        hand: [
          { number: 7, sprint: 1 },
          { number: 17, sprint: 2 },
        ],
        result: {
          winnerID: ai.playerID,
          winnerRole: 'fugitive',
          reason: 'manhunt_missed',
          searches: 2,
        },
        roomData: {
          ...snapshot.view.fugitive.roomData,
          players: {
            [human.playerID]: marshal,
            [ai.playerID]: fugitive,
          },
        },
      },
    },
  };
}

function lobbyRoom() {
  return {
    roomID,
    gameType: 'fugitive',
    status: 'playing',
    visibility: 'private',
    ownerUserID: human.userID,
    ownerPlayerID: human.playerID,
    maxPlayers: 2,
    playerCount: 2,
    currentMatchID: matchID,
    currentMatchStatus: 'running',
    nextRoundNo: 2,
    createdAt: '2026-10-31T00:00:00Z',
    updatedAt: '2026-10-31T00:00:00Z',
    turnTimeoutSeconds: 120,
    players: [human, ai],
    metrics: {
      fugitive: {
        highestRevealed: 35,
        hiddenHideoutCount: 1,
        progressCurrent: 35,
        progressTotal: 42,
      },
    },
  };
}

async function mockSession(
  page: Page,
  snapshot = gameSnapshot(),
  status: 'match' | 'playing' = 'playing',
  commands: string[] = [],
  onCommand?: (command: string, send: (next: ReturnType<typeof gameSnapshot>) => void) => void,
) {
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
  await page.route(`**/pam-api/platform/rooms/${roomID}?**`, route => route.fulfill({
    json: {
      status_code: 0,
      message: 'ok',
      data: {
        roomID,
        gameType: 'fugitive',
        status,
        visibility: 'private',
        ownerUserID: human.userID,
        ownerPlayerID: human.playerID,
        maxPlayers: 2,
        playerCount: 2,
        currentMatchID: matchID,
        currentMatchStatus: status === 'match' ? 'preparing' : 'running',
        nextRoundNo: 2,
        createdAt: '2026-10-25T00:00:00Z',
        updatedAt: '2026-10-25T00:00:00Z',
        turnTimeoutSeconds: 120,
        players: [human, ai],
        metrics: {
          fugitive: {
            highestRevealed: 0,
            hiddenHideoutCount: 2,
            progressCurrent: 9,
            progressTotal: 42,
          },
        },
      },
    },
  }));
  await page.routeWebSocket('**/ws?**', socket => {
    socket.send(JSON.stringify(snapshot));
    socket.onMessage(message => {
      commands.push(String(message));
      onCommand?.(String(message), next => socket.send(JSON.stringify(next)));
    });
  });
  return commands;
}

async function mockLobby(page: Page, avatar = '', rooms: unknown[] = []) {
  await page.route('**/pam-api/platform/auth/profile', route => route.fulfill({
    json: {
      status_code: 0,
      message: 'ok',
      data: {
        user_id: human.userID,
        display_name: human.displayName,
        avatar,
      },
    },
  }));
  await page.route('**/pam-api/platform/rooms?**', route => route.fulfill({
    json: {
      status_code: 0,
      message: 'ok',
      data: { rooms },
    },
  }));
  await page.route('**/pam-api/platform/history/stats?**', route => route.fulfill({
    json: {
      status_code: 0,
      message: 'ok',
      data: {
        totalGames: 0,
        wins: 0,
        winRate: 0,
        avgScore: 0,
        gamesByRole: {},
        winsByRole: {},
      },
    },
  }));
  await page.route('**/pam-api/platform/history/games?**', route => route.fulfill({
    json: { status_code: 0, message: 'ok', data: { games: [] } },
  }));
}

async function expectNoDocumentOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() =>
    document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

test('Fugitive mobile lobby uses product chrome and shared entry flows', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockLobby(page, '', [lobbyRoom()]);
  await page.goto('/game/fugitive');

  const createButton = page.getByRole('button', { name: /创建房间/ });
  const shareButton = page.getByRole('button', { name: /分享游戏/ });
  await expect(createButton).toBeVisible();
  await expect(shareButton).toBeVisible();
  await expect(page.locator('.mobile-system')).toHaveCount(0);
  await expect(page.locator('.home-wrap')).toHaveCount(0);
  await expect(page.getByText('了解玩法', { exact: true })).toHaveCount(0);
  await expect(page.getByText('第一次来？读懂规则')).toHaveCount(0);
  await expect(createButton).toHaveCSS('justify-content', 'center');
  await expect(createButton).toHaveCSS('align-items', 'center');
  await expect(shareButton).toHaveCSS('justify-content', 'center');
  await expect(shareButton).toHaveCSS('align-items', 'center');
  const roomCard = page.locator('[data-game-mobile-room-card]');
  await expect(roomCard).toHaveCount(1);
  await expect(roomCard.getByText('房间号', { exact: true })).toBeVisible();
  await expect(roomCard.getByText(roomID, { exact: true })).toHaveCount(1);
  await expect(roomCard.getByText('最高公开 35', { exact: true })).toBeVisible();
  await expect(roomCard.getByRole('progressbar', { name: '逃亡进度' }))
    .toHaveAttribute('aria-valuenow', '35');

  await createButton.click();
  const createDialog = page.getByRole('dialog', { name: '创建房间' });
  await expect(createDialog).toBeVisible();
  await expect(createDialog.getByRole('button', { name: '公开房间' })).toBeVisible();
  await expect(createDialog.getByRole('button', { name: '私密房间' })).toBeVisible();
  await expect(createDialog.getByRole('button', { name: '公开房间' }))
    .toHaveCSS('background-color', 'rgb(32, 53, 42)');
  await expect(createDialog.getByRole('button', { name: '创建并入座' }))
    .toHaveCSS('color', 'rgb(45, 27, 16)');
  await expect(createDialog.getByRole('button', { name: '创建并入座' }))
    .toHaveCSS('background-color', 'rgb(226, 145, 93)');
  await expect(createDialog.getByText('午夜追缉 · 固定 2 人 · 每回合 120 秒'))
    .toBeVisible();
  await expect(createDialog.getByRole('textbox')).toHaveCount(0);
  await expect(createDialog.getByRole('combobox')).toHaveCount(0);
  await page.getByRole('button', { name: '关闭面板' }).click();

  await shareButton.click();
  await expect(page.getByRole('dialog', { name: '分享 Fugitive' })).toBeVisible();
  await expect(page.getByText('https://board.gamebus.online/game/fugitive', { exact: true }))
    .toBeVisible();
  await expect(page.getByRole('button', { name: /复制游戏链接/ })).toBeVisible();
  await page.getByRole('button', { name: '关闭面板' }).click();
  const roomLookup = page.getByRole('textbox', { name: '查找房间号' });
  await expect(roomLookup).toBeVisible();
  await expect(roomLookup).toHaveAttribute('placeholder', '输入完整房间号');
  await expect(page.getByText('输入完整房间号，找到朋友的追逐。')).toHaveCount(0);
  await expect(roomLookup).toHaveCSS('font-size', '16px');
  await expect(roomLookup).toHaveCSS('padding-left', '10px');
  await expect(roomLookup).toHaveCSS('padding-right', '10px');
  await expect(roomLookup.locator('xpath=..')).toHaveCSS('margin-top', '12px');
  await expect(roomLookup).toHaveCSS('border-top-width', '0px');
  await expect(roomLookup).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const roomSearch = page.getByRole('textbox', { name: '搜索房间号或房主' });
  await expect(roomSearch).toHaveCSS('border-top-width', '0px');
  await expect(roomSearch).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(page.getByRole('button', { name: '查找房间' })).toBeDisabled();

  await page.goto('/game/fugitive/guide');
  const guidePrimary = page.getByRole('button', { name: /下一步/ });
  await expect(guidePrimary).toHaveCSS('color', 'rgb(45, 27, 16)');
  await expect(guidePrimary).toHaveCSS('background-color', 'rgb(226, 145, 93)');

  await page.goto('/game/fugitive/me');
  const emptyHistory = page.getByRole('status');
  await expect(emptyHistory).toContainText('还没有追逃记录');
  const emptyBox = await emptyHistory.boundingBox();
  expect(emptyBox).not.toBeNull();
  expect(emptyBox!.height).toBeLessThanOrEqual(120);
  await expectNoDocumentOverflow(page);
});

test('Fugitive desktop clips the rail profile image inside its avatar', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await mockLobby(page, avatarDataURL);
  await page.goto('/game/fugitive');

  const railAvatar = page.locator('.side-nav [aria-label="个人资料"]');
  const monogram = railAvatar.locator('[data-game-avatar]');
  const image = monogram.locator('img');
  await expect(image).toBeVisible();
  await expect(monogram).toHaveCSS('overflow', 'hidden');

  const [railBox, monogramBox, imageBox] = await Promise.all([
    railAvatar.boundingBox(),
    monogram.boundingBox(),
    image.boundingBox(),
  ]);
  expect(railBox).not.toBeNull();
  expect(monogramBox).not.toBeNull();
  expect(imageBox).not.toBeNull();
  expect(monogramBox!.width).toBe(40);
  expect(monogramBox!.height).toBe(40);
  for (const box of [monogramBox!, imageBox!]) {
    expect(box.x).toBeGreaterThanOrEqual(railBox!.x);
    expect(box.y).toBeGreaterThanOrEqual(railBox!.y);
    expect(box.x + box.width).toBeLessThanOrEqual(railBox!.x + railBox!.width);
    expect(box.y + box.height).toBeLessThanOrEqual(railBox!.y + railBox!.height);
  }
  await expectNoDocumentOverflow(page);
});

for (const [width, height] of [[1024, 768], [1440, 900]]) {
  test(`Fugitive PC public pages constrain large uploaded avatars at ${width}×${height}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    const room = lobbyRoom();
    room.players[0].avatar = largeAvatar;
    await mockLobby(page, largeAvatar, [room]);
    await page.route('**/pam-api/platform/rankings?**', route => route.fulfill({ json: {
      status_code: 0, message: 'ok', data: { entries: [{
        userID: human.userID, playerID: human.playerID, displayName: human.displayName,
        avatar: largeAvatar, totalGames: 5, metric: { fugitive: { wins: 3, winRate: 0.6 } },
      }] },
    } }));
    for (const [scene, suffix] of [['lobby',''],['rankings','/rankings'],['guide','/guide'],['profile','/me']]) {
      await page.goto(`/game/fugitive${suffix}`);
      await expect(page.locator(`[data-game-public-page="${scene}"]`)).toBeVisible();
      await expect(page.locator('[data-game-loading]')).toHaveCount(0);
      await expect(page.locator('[data-game-shell-header]')).toHaveCSS('min-height', '72px');
      const images = page.locator('[data-game-avatar] img');
      await expect(images.first()).toBeVisible();
      const boxes = await images.evaluateAll(nodes => nodes.map(node => {
        const bounds = node.getBoundingClientRect(), avatar = node.parentElement!.getBoundingClientRect();
        return { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height,
          avatarWidth: avatar.width, avatarHeight: avatar.height };
      }));
      for (const box of boxes) {
        expect(box.width).toBeLessThanOrEqual(76);
        expect(box.height).toBeLessThanOrEqual(76);
        expect(Math.abs(box.width - box.avatarWidth)).toBeLessThanOrEqual(2);
        expect(Math.abs(box.height - box.avatarHeight)).toBeLessThanOrEqual(2);
        expect(box.width).toBe(box.height);
      }
      const name = page.locator('[data-game-shell-profile] .header-profile-name');
      await expect(name).toHaveText(human.displayName);
      expect(await name.evaluate(node => node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(1);
      if (scene === 'lobby') {
        expect((await page.locator('[data-game-room-card]').first().boundingBox())!.height).toBeLessThan(320);
      }
      if (scene === 'guide') {
        const visual = (await page.locator('[aria-label^="玩法图示："]').boundingBox())!;
        expect(visual.width).toBeGreaterThan(200);
        expect(visual.height).toBeGreaterThan(200);
        expect(visual.height).toBeLessThanOrEqual(500);
        expect(Math.abs(visual.width / visual.height - 158 / 159)).toBeLessThan(0.003);
      }
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(height + 1);
      await expectNoDocumentOverflow(page);
      await page.screenshot({ path: testInfo.outputPath(`${scene}.png`) });
    }
    await page.goto('/game/fugitive/cards');
    await expect(page.locator('.catalog-entry')).toHaveCount(43);
    await page.getByRole('textbox', { name: '搜索牌号', exact: true }).fill('42');
    await expect(page.locator('.catalog-entry')).toHaveCount(1);
    await page.getByRole('button', { name: '查看牌库 42 号', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(height + 1);
    await expectNoDocumentOverflow(page);
  });
}

for (const [width, height] of [[768, 640], [1024, 768], [1440, 900], [2560, 1440]]) {
  for (const role of ['fugitive', 'marshal']) {
    test(`Fugitive PC ${role} keeps route, hand, decks and actions reachable at ${width}×${height}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height });
      await mockSession(page, role === 'fugitive' ? gameSnapshot() : marshalSearchSnapshot());
      await page.goto(`/game/fugitive/match?roomID=${roomID}`);
      const route = page.getByTestId('fugitive-route');
      await expect(route).toBeVisible();
      for (const selector of ['.route-board','.hand-panel','.desktop-supply','.mission-card [data-game-primary-action]']) {
        const box = (await page.locator(selector).boundingBox())!;
        expect(box.y).toBeGreaterThanOrEqual(72);
        expect(box.y + box.height, selector).toBeLessThanOrEqual(height + 1);
      }
      const cards = page.locator('.route-card-button .playing-card,.route-card-button .card-back');
      for (const text of await page.locator('.desktop-supply .deck-info > b,.desktop-supply .deck-count').all()) {
        expect(await text.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
        await expect(text).toHaveCSS('white-space', 'nowrap');
      }
      const sprite = page.locator('.route-card-button [data-fugitive-scene-image]').first();
      if (await sprite.count()) {
        await sprite.evaluate((node: HTMLImageElement) => node.decode());
        const aspect = await sprite.evaluate((node: HTMLImageElement) => {
          const box = node.getBoundingClientRect();
          return Math.abs(box.width / box.height - node.naturalWidth / node.naturalHeight);
        });
        expect(aspect).toBeLessThan(0.001);
      }
      const routeScroll = await page.locator('.route-scroll').boundingBox();
      for (const card of await cards.all()) {
        const box = (await card.boundingBox())!;
        expect(box.y).toBeGreaterThanOrEqual(routeScroll!.y);
        expect(box.y + box.height).toBeLessThanOrEqual(routeScroll!.y + routeScroll!.height + 1);
      }
      const actions = page.locator('.mission-card [data-game-primary-action]');
      const before = await actions.boundingBox();
      await page.locator('[data-game-scroll-region="fugitive-action-details"]').evaluate(node => node.scrollTop = node.scrollHeight);
      expect(await actions.boundingBox()).toEqual(before);
      if (role === 'fugitive') {
        await actions.getByRole('button', { name: /选择藏身点/ }).click();
        await expect(page.getByRole('dialog')).toBeVisible();
      } else {
        const details = page.locator('[data-game-scroll-region="fugitive-action-details"]');
        await details.getByRole('button', { name: '搜查号码 5', exact: true }).click();
        await expect(actions.getByRole('button', { name: /搜查所选 1 处/ })).toBeEnabled();
      }
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(height + 1);
      await expectNoDocumentOverflow(page);
      await page.screenshot({ path: testInfo.outputPath('pc-layout.png') });
    });
  }
}

for (const [width, height] of [[1024, 640], [1440, 900]]) {
  for (const stage of engineStates.fugitive) {
    test(`Fugitive PC engine phase ${stage.key} is accessible at ${width}×${height}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height });
      const snapshot = structuredClone(stage.view);
      snapshot.roomID = roomID;
      snapshot.matchID = matchID;
      snapshot.view.fugitive.roomData.turnDeadline = new Date(Date.now() + 60_000).toISOString();
      await mockSession(page, snapshot);
      await page.goto(`/game/fugitive/match?roomID=${roomID}`);
      if (stage.key === 'end') {
        await expect(page.locator('[data-game-final-result-variant="quiet"]')).toBeVisible();
        const viewBoard = page.getByRole('button', { name: '查看终局牌桌', exact: true });
        const box = (await viewBoard.boundingBox())!;
        expect(box.y + box.height).toBeLessThanOrEqual(height);
        await viewBoard.click();
        await expect(page.getByTestId('fugitive-route')).toBeVisible();
        await page.locator('.mission-card').getByRole('button', { name: '查看结算', exact: true }).click();
        await expect(page.locator('[data-game-final-result]')).toBeVisible();
      } else {
        await expect(page.getByTestId('fugitive-route')).toBeVisible();
        for (const selector of ['.hand-panel','.desktop-supply','.mission-card [data-game-primary-action]']) {
          const box = (await page.locator(selector).boundingBox())!;
          expect(box.y + box.height, `${stage.key}: ${selector}`).toBeLessThanOrEqual(height + 1);
        }
        const scroll = page.locator('.route-scroll');
        await scroll.focus();
        await page.keyboard.press('End');
        await expect(scroll).toBeFocused();
      }
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(height + 1);
      await page.screenshot({ path: testInfo.outputPath('engine-phase.png') });
    });
  }
}

for (const viewport of [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
]) {
  test(`Fugitive room seats align at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await mockSession(page, roomSnapshot(), 'match');
    await page.goto(`/game/fugitive/match?roomID=${roomID}`);

    await expect(page.locator('[data-game-room-heading]')).toBeVisible();
    await expect(page.locator('[data-game-shell-header]')).toHaveCount(0);
    await expect(page.locator('[data-game-shell-platform-home]')).toBeHidden();
    await expect(page.locator('[data-game-shell-profile]')).toBeHidden();
    const seats = page.locator('[data-game-mobile-room-seat]');
    await expect(seats).toHaveCount(2);
    await expect(seats.nth(1).locator('[data-fugitive-ai-avatar]')).toBeVisible();
    await expect(seats.nth(1)).toContainText('追捕者');
    await expect(seats.nth(1)).toContainText('人机');
    const first = await seats.nth(0).boundingBox();
    const second = await seats.nth(1).boundingBox();
    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    expect(Math.abs(first!.y - second!.y)).toBeLessThanOrEqual(1);
    expect(Math.abs(first!.height - second!.height)).toBeLessThanOrEqual(1);

    const remove = await seats.nth(1).getByRole('button', { name: '管理席位 2' }).boundingBox();
    expect(remove).not.toBeNull();
    expect(remove!.x).toBeGreaterThanOrEqual(second!.x);
    expect(remove!.y).toBeGreaterThanOrEqual(second!.y);
    expect(remove!.x + remove!.width).toBeLessThanOrEqual(second!.x + second!.width);
    expect(remove!.y + remove!.height).toBeLessThanOrEqual(second!.y + second!.height);
    await expectNoDocumentOverflow(page);
  });
}

for (const [role, width, height] of [
  ['fugitive', 320, 568], ['fugitive', 360, 640], ['fugitive', 390, 600],
  ['fugitive', 667, 375], ['fugitive', 767, 640], ['marshal', 320, 568],
] as const) {
  test(`Fugitive mobile ${role} can scroll to the complete hand at ${width}×${height}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    await mockSession(page, role === 'fugitive' ? gameSnapshot() : marshalSearchSnapshot());
    await page.goto(`/game/fugitive/match?roomID=${roomID}`);
    await expect(page.getByTestId('fugitive-route')).toBeVisible();
    const content = page.locator('[data-game-match-body="stage"]');
    const frames = page.locator('[data-game-match-topbar-row], [data-game-match-body="stage"], [data-game-match-actions]');
    const geometry = () => frames.evaluateAll(nodes => nodes.map(node => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return { x, y, width, height };
    }));
    const before = await geometry();
    expect(before).toHaveLength(3);
    const bounds = (await content.boundingBox())!;
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await page.mouse.wheel(0, 700);
    await expect.poll(() => content.evaluate(node => node.scrollTop)).toBeGreaterThan(0);
    const card = page.locator(role === 'fugitive'
      ? '.hand-panel .compact-card' : '.hand-panel .evidence-card').last();
    await card.evaluate(node => node.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
    const hand = (await card.boundingBox())!;
    expect(hand.y).toBeGreaterThanOrEqual(bounds.y - 1);
    expect(hand.y + hand.height).toBeLessThanOrEqual(bounds.y + bounds.height + 1);
    const offset = await content.evaluate(node => node.scrollTop);
    if (role === 'fugitive') {
      await card.click();
      await expect(page.getByRole('dialog')).toContainText('前往 42 号藏身点');
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      expect(Math.abs(await content.evaluate(node => node.scrollTop) - offset)).toBeLessThanOrEqual(1);
    }
    const after = await geometry();
    for (let i = 0; i < before.length; i++) for (const metric of ['x', 'y', 'width', 'height'] as const) {
      expect(Math.abs(before[i][metric] - after[i][metric]), `${i}.${metric}`).toBeLessThanOrEqual(1);
    }
    const actions = (await page.getByTestId('fugitive-mobile-dock').boundingBox())!;
    expect(actions.y + actions.height).toBeLessThanOrEqual(height + 1);
    for (const button of await page.locator('.dock-actions button').all()) {
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    await expectNoDocumentOverflow(page);
    expect(await page.evaluate(() => document.scrollingElement!.scrollTop)).toBe(0);
    await page.screenshot({ path: testInfo.outputPath('hand-scrolled.png') });
  });
}

test('Fugitive mobile route and action dock fit 390x844', async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on('pageerror', error => pageErrors.push(error));
  await page.setViewportSize({ width: 390, height: 844 });
  await mockSession(page);
  await page.goto(`/game/fugitive/match?roomID=${roomID}`);

  await expect(page.locator('[data-game-mobile-topbar]')).toBeVisible();
  await expect(page.locator('[data-game-desktop-topbar]')).toBeHidden();
  await expect(page.getByTestId('fugitive-route')).toBeVisible();
  await expect(page.getByTestId('fugitive-mobile-dock')).toBeVisible();
  await expect(page.locator('.mobile-system')).toHaveCount(0);
  await expect(page.locator('.home-wrap')).toHaveCount(0);
  await expect(page.getByText('选择新的藏身点，或原地潜伏')).toBeVisible();
  await page.getByTestId('fugitive-mobile-dock')
    .getByRole('button', { name: /选择藏身点/ }).click();
  await page.getByRole('button', { name: '选择地点 20' }).click();
  await expect(page.getByRole('heading', { name: '前往 20 号藏身点' })).toBeVisible();
  await expectNoDocumentOverflow(page);
  expect(pageErrors).toEqual([]);
});

for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
  test(`Fugitive can finish opening after spending all sprint cards at ${width}×${height}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    const opening = gameSnapshot();
    const runner = opening.view.fugitive;
    runner.hand = [1, 2, 3, 6, 9, 12, 16, 24, 42].map(number => ({
      number, sprint: baseDeck.cards.find(card => card.n === number)!.sprint ?? 0,
    }));
    runner.playerData[human.playerID].handCount = runner.hand.length;
    Object.assign(runner.roomData, {
      gameStatus: 'opening', roundNo: 1, openingHideoutsPlaced: 0,
      hiddenHideoutCount: 0, route: [runner.roomData.route[0]], activityLog: [], lastData: undefined,
    });
    const afterSprint = structuredClone(opening);
    afterSprint.seq++;
    afterSprint.view.fugitive.hand = [{ number: 42, sprint: 0 }];
    afterSprint.view.fugitive.playerData[human.playerID].handCount = 1;
    afterSprint.view.fugitive.roomData.openingHideoutsPlaced = 1;
    afterSprint.view.fugitive.roomData.hiddenHideoutCount = 1;
    afterSprint.view.fugitive.roomData.route.push({
      index: 1, revealed: false, sprintCount: 7,
      card: runner.hand[0], sprints: runner.hand.slice(1, -1),
    });
    const marshalDraw = structuredClone(afterSprint);
    marshalDraw.seq++;
    Object.assign(marshalDraw.view.fugitive.roomData, {
      gameStatus: 'draw', currentPlayer: ai.playerID, drawsRemaining: 2,
    });
    let respond = () => {};
    const commands = await mockSession(page, opening, 'playing', [], (raw, send) => {
      const command = JSON.parse(raw);
      if (command.type === 'game_play_hideout') respond = () => send(afterSprint);
      if (command.type === 'game_finish_opening') respond = () => send(marshalDraw);
    });
    await page.goto(`/game/fugitive/match?roomID=${roomID}`);
    const actions = width < 768 ? page.locator('.dock-actions') : page.locator('.mission-card');
    const finish = actions.getByRole('button', { name: '完成初始路线', exact: true });
    await expect(finish).toBeDisabled();
    const geometry = async () => {
      const route = await page.getByTestId('fugitive-route').boundingBox();
      const action = await actions.boundingBox();
      return { route: route!, action: action! };
    };
    const before = await geometry();
    const expectStable = async () => {
      const next = await geometry();
      for (const area of ['route', 'action'] as const) {
        for (const metric of ['x', 'y', 'width', 'height'] as const) {
          expect(Math.abs(next[area][metric] - before[area][metric]), `${area}.${metric}`).toBeLessThanOrEqual(1);
        }
      }
    };
    await actions.getByRole('button', { name: /选择藏身点/ }).click();
    await page.getByRole('button', { name: '选择地点 1', exact: true }).click();
    const move = page.getByRole('dialog');
    const sprintCards = move.locator('.sprint-grid button');
    await expect(sprintCards).toHaveCount(7);
    for (const button of await sprintCards.all()) await button.click();
    await move.getByRole('button', { name: '确认暗置', exact: true }).click();
    await expect.poll(() => commands.map(raw => JSON.parse(raw)).filter(command => command.type === 'game_play_hideout')).toHaveLength(1);
    expect(commands.map(raw => JSON.parse(raw)).find(command => command.type === 'game_play_hideout').payload)
      .toEqual({ fugitive: { playHideout: { hideout: 1, sprints: [2, 3, 6, 9, 12, 16, 24] } } });
    await expectStable();
    respond();
    await expect(finish).toBeEnabled();
    await expectStable();
    await actions.getByRole('button', { name: /选择藏身点/ }).click();
    await expect(page.getByRole('dialog')).toContainText('第 2 处可选');
    await expect(page.getByRole('dialog')).toContainText('当前手牌无法到达新的藏身点');
    await page.getByRole('dialog').getByRole('button', { name: '完成初始路线', exact: true }).click();
    await expect.poll(() => commands.map(raw => JSON.parse(raw)).filter(command => command.type === 'game_finish_opening')).toHaveLength(1);
    expect(commands.map(raw => JSON.parse(raw)).find(command => command.type === 'game_finish_opening').payload)
      .toEqual({ fugitive: { finishOpening: {} } });
    await expect(finish).toBeDisabled();
    await expectStable();
    respond();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('.turn-instruction')).toContainText('Rook · AI 正在行动');
    await expectStable();
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(height + 1);
    await testInfo.attach('opening-layout.json', {
      body: JSON.stringify({ before, after: await geometry() }, null, 2),
      contentType: 'application/json',
    });
    await page.screenshot({ path: testInfo.outputPath('opening-finished.png') });
  });
}

test('Fugitive marshal can select and submit a hideout search on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const commands = await mockSession(page, marshalSearchSnapshot());
  await page.goto(`/game/fugitive/match?roomID=${roomID}`);

  const openNotebook = page.getByTestId('fugitive-mobile-dock')
    .getByRole('button', { name: '打开推理手册' });
  await expect(openNotebook).toBeEnabled();
  await expect(openNotebook).toHaveCSS('background-color', 'rgb(154, 195, 164)');
  await expect(openNotebook).toHaveCSS('color', 'rgb(19, 36, 26)');
  await expect(openNotebook).toHaveCSS('border-top-color', 'rgb(168, 210, 180)');
  await openNotebook.click();

  const notebook = page.getByRole('dialog', { name: '你的私密推理手册' });
  await notebook.getByRole('button', { name: '搜查号码 5' }).click();
  await notebook.getByRole('button', { name: '搜查所选 1 处' }).click();
  await page.getByRole('dialog', { name: '锁定这个藏身点？' })
    .getByRole('button', { name: '确认搜查' }).click();

  await expect.poll(() => commands.map(command => JSON.parse(command))
    .find(command => command.type === 'game_search_hideouts')).toMatchObject({
    type: 'game_search_hideouts',
    payload: {
      fugitive: {
        searchHideouts: { numbers: [5] },
      },
    },
  });
});

test('Fugitive mobile result and final board controls stay aligned', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockSession(page, marshalEndedSnapshot());
  await page.goto(`/game/fugitive/match?roomID=${roomID}`);

  await expect(page.locator('[data-game-result-topbar]')).toBeHidden();
  await expectMobileFinalResultLayout(page);
  await expect(page.locator('[data-game-mobile-topbar]')).toHaveCount(0);
  const review = page.getByRole('button', { name: '查看终局牌桌' });
  await expect(review).toBeVisible();
  const reviewLayout = await review.evaluate(element => {
    return {
      justifyContent: getComputedStyle(element).justifyContent,
      iconCount: element.querySelectorAll('svg').length,
    };
  });
  expect(reviewLayout.justifyContent).toBe('center');
  expect(reviewLayout.iconCount).toBe(1);

  await review.click();
  await expect(page.locator('[data-game-mobile-topbar]')).toBeVisible();
  await expect(page.locator('[data-game-desktop-topbar]')).toBeHidden();
  await expect(page.getByRole('button', { name: '查看路线地点 5' })).toBeVisible();
  await expect(page.getByRole('button', { name: '查看路线地点 9' })).toBeVisible();
  await expect(page.locator('.route-stop').filter({
    has: page.getByRole('button', { name: '查看路线地点 9' }),
  }).locator('.stop-state')).toHaveText('终局公开 · 冲刺 +2');
  await expect(page.getByText('终局已公开所有藏身点与附带冲刺牌。')).toBeVisible();
  await expect(page.getByText('下一处', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: '查看路线地点 9' }).click();
  const routeDetail = page.getByRole('dialog', { name: '09 号藏身点' });
  await expect(routeDetail.getByText('该地点在终局结算后公开。')).toBeVisible();
  await expect(routeDetail.getByText(/04（\+2）/)).toBeVisible();
  await page.keyboard.press('Escape');
  const settlement = page.getByTestId('fugitive-mobile-dock')
    .getByRole('button', { name: /查看结算/ });
  const settlementBox = await settlement.boundingBox();
  expect(settlementBox).not.toBeNull();
  expect(844 - settlementBox!.y - settlementBox!.height).toBeGreaterThanOrEqual(8);

  await page.getByRole('button', { name: '追逐记录' }).click();
  const historyDialog = page.getByRole('dialog', { name: '每一步，都留下痕迹。' });
  await expect(historyDialog.locator('.full-log p')
    .filter({ hasText: '（AI 操作）' })).toBeVisible();
  await expect(historyDialog.locator('.full-log p')
    .filter({ hasText: '（超时托管）' })).toBeVisible();
  await expectNoDocumentOverflow(page);
});

test('Fugitive desktop keeps route, hand, and mission visible at 1440x900', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await mockSession(page);
  await page.goto(`/game/fugitive/match?roomID=${roomID}`);

  await expect(page.getByRole('heading', { name: '逃亡路线' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /我的手牌/ })).toBeVisible();
  await expect(page.getByText('消失在天亮之前。')).toBeVisible();
  await expect(page.locator('.game-footnote')).toBeHidden();
  await expectNoDocumentOverflow(page);
});

test('Fugitive desktop game chrome is bounded on an ultra-wide viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 2557, height: 1293 });
  await mockSession(page);
  await page.goto(`/game/fugitive/match?roomID=${roomID}`);

  const frames = page.locator('[data-game-match-topbar], .game-main');
  await expect(frames).toHaveCount(2);
  const geometry = await frames.evaluateAll(elements => elements.map(element => {
    const box = element.getBoundingClientRect();
    return {
      width: box.width,
      center: box.left + box.width / 2,
    };
  }));
  // The shared frame has two 1px borders; its stage also reserves 32px gutters.
  for (const [index, frame] of geometry.entries()) {
    expect(frame.width).toBeLessThanOrEqual(1700.5);
    expect(frame.width).toBeGreaterThanOrEqual(index === 0 ? 1698 : 1634);
    expect(Math.abs(frame.center - 2557 / 2)).toBeLessThanOrEqual(1);
  }
  await expectNoDocumentOverflow(page);
});
