import { test, expect, type Page, type WebSocketRoute } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { GoldMinerRoomView } from '../src/api/generated/game-platform';

const fixtures = JSON.parse(readFileSync(new URL('../src/features/dev-preview/goldminer-fixtures.json', import.meta.url), 'utf8'));
type Envelope = { seq: number; view: { goldminer: GoldMinerRoomView } };
const productionURL = process.env.GOLDMINER_PRODUCTION_URL;
const geometry = (page: Page) => page.evaluate(() =>
    ['[data-game-board-area]', '[data-game-board-actions]'].map(selector => {
        const r = document.querySelector(selector)!.getBoundingClientRect();
        return [r.x, r.y, r.width, r.height];
    }));
const stable = (before: number[][], after: number[][]) => {
    for (let i = 0; i < before.length; i++) for (let j = 0; j < 4; j++)
        expect(Math.abs(before[i][j] - after[i][j])).toBeLessThanOrEqual(1);
};

async function mount(page: Page, sample: Envelope, onCommand: (command: { type: string; commandID: string; payload: { goldminer: { buy?: { item: string } } } }, socket: WebSocketRoute) => void,
    onConnect?: (socket: WebSocketRoute) => void) {
    const d = sample.view.goldminer.roomData;
    d.serverTime = new Date().toISOString();
    d.roundStart = d.serverTime;
    d.turnDeadline = new Date(Date.now() + 60000).toISOString();
    await page.route('**/pam-api/**', async route => {
        const url = new URL(route.request().url());
        const data = url.pathname.endsWith('/auth/profile')
            ? { user_id: 'preview-player', display_name: '预览矿友', roles: ['player'] }
            : url.pathname.includes('/rooms/')
                ? { roomID: 'PREVIEW-GOLDMINER', gameType: 'goldminer', status: 'playing', visibility: 'public', ownerUserID: 'preview-player', ownerPlayerID: 'preview-player', maxPlayers: 8, playerCount: 8, currentMatchID: 'preview-goldminer-r1', currentMatchStatus: 'running', nextRoundNo: 2, createdAt: d.serverTime, updatedAt: d.serverTime, players: Object.values(d.players), metrics: { goldminer: { progressCurrent: 0, progressTotal: 8 } } }
                : { completed: true, options: [] };
        await route.fulfill({ json: { status_code: 200, message: 'ok', data } });
    });
    await page.routeWebSocket('**/ws**', socket => {
        socket.send(JSON.stringify(sample));
        onConnect?.(socket);
        socket.onMessage(message => onCommand(JSON.parse(String(message)), socket));
    });
    await page.goto(`${productionURL ?? ''}/game/goldminer/match?roomID=PREVIEW-GOLDMINER`);
    await expect(page.locator('canvas')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
}

for (const round of [1, 6, 8]) test(`empty hook resumes immediately in round ${round} when it reaches the dock`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const sample: Envelope = structuredClone(fixtures.find((f: { key: string }) => f.key === 'play-1').view);
    const d = sample.view.goldminer.roomData, self = d.miners[sample.view.goldminer.playerId];
    d.round = round;
    self.hook = { phase: 'return', length: 53, speed: 530, itemID: 0, angle: .6, idleAt: '0' };
    let drops = 0;
    await mount(page, sample, command => { if (command.type === 'game_drop') drops++; }, socket => {
        setTimeout(() => { self.hook = { ...self.hook, phase: 'swing', length: 48 }; sample.seq++; socket.send(JSON.stringify(sample)); }, 100);
    });
    const before = await geometry(page);
    const drop = page.getByRole('button', { name: '下钩', exact: true });
    await expect(drop).toBeEnabled({ timeout: 1500 });
    await expect(page.getByRole('status').filter({ hasText: '瞄准了，就下钩' })).toBeVisible();
    await drop.click();
    await expect.poll(() => drops).toBe(1);
    stable(before, await geometry(page));
    await page.screenshot({ path: `/tmp/goldminer-feedback-empty-${round}.png` });
});

for (const width of [390, 1440]) test(`dynamite works when the grab arrives before the drop ack at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    const sample: Envelope = structuredClone(fixtures.find((f: { key: string }) => f.key === 'play-1').view);
    const d = sample.view.goldminer.roomData, id = sample.view.goldminer.playerId, self = d.miners[id];
    self.hook = { phase: 'swing', length: 48, speed: 0, itemID: 0, angle: .6, idleAt: '0' };
    self.dynamite = 3;
    const money = self.money;
    const commands: string[] = [];
    await mount(page, sample, (command, socket) => {
        commands.push(command.type);
        if (command.type === 'game_drop') {
            const m = d.minerals[0];
            m.kind = 'diamond-mole';
            m.owner = id;
            m.x = self.x + Math.sin(.6) * 300;
            m.y = self.y + Math.cos(.6) * 300;
            self.hook = { phase: 'return', length: 300, speed: 230, itemID: m.id, angle: .6, idleAt: '0' };
            d.activityLog.push({ id: (d.activityLog.at(-1)?.id ?? 0) + 1, round: d.round, at: '0', playerID: id, kind: 'drop', value: 0 });
        } else if (command.type === 'game_dynamite') {
            self.dynamite--;
            self.hook.itemID = 0;
            self.hook.speed = 530;
            d.minerals[0].removed = true;
            d.activityLog.push({ id: (d.activityLog.at(-1)?.id ?? 0) + 1, round: d.round, at: '0', playerID: id, kind: 'dynamite', value: 0 });
        } else return;
        sample.seq++;
        d.serverTime = new Date().toISOString();
        socket.send(JSON.stringify(sample));
        // Deliberately withhold COMMAND_RESULT: the own event must release pending.
    });
    const before = await geometry(page);
    await page.getByRole('button', { name: '下钩', exact: true }).click();
    const blast = page.getByRole('button', { name: '炸药 ×3', exact: true });
    await expect(blast).toBeEnabled();
    await blast.click();
    await expect(page.getByRole('button', { name: '炸药 ×2', exact: true })).toBeDisabled();
    expect(commands).toEqual(['game_drop', 'game_dynamite']);
    expect(self.money).toBe(money);
    stable(before, await geometry(page));
    await page.screenshot({ path: `/tmp/goldminer-feedback-dynamite-${width}.png` });
});

test('shop limits all five items including dynamite and resets purchases next round', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const sample: Envelope = structuredClone(fixtures.find((f: { key: string }) => f.key === 'shop-1').view);
    const d = sample.view.goldminer.roomData, id = sample.view.goldminer.playerId, self = d.miners[id];
    self.money = 10000;
    self.nextBuffs = {};
    self.shopReady = false;
    self.dynamite = 3;
    const bought: string[] = [];
    let socket: WebSocketRoute;
    await mount(page, sample, (command, ws) => {
        socket = ws;
        if (command.type !== 'game_buy') return;
        const item = command.payload.goldminer.buy!.item;
        bought.push(item);
        self.nextBuffs[item] = true;
        self.money -= d.shop.find(offer => offer.id === item)!.price;
        if (item === 'dynamite') self.dynamite++;
        d.activityLog.push({ id: (d.activityLog.at(-1)?.id ?? 0) + 1, round: d.round, at: '0', playerID: id, kind: 'purchase', value: 0 });
        sample.seq++;
        ws.send(JSON.stringify(sample));
    });
    const before = await geometry(page);
    await page.getByRole('button', { name: '购买道具', exact: true }).click();
    await expect(page.getByText('每种道具每回合限购一个', { exact: false })).toBeVisible();
    for (const item of d.shop) {
        const card = page.locator('.gm-shop article').filter({ has: page.getByRole('heading', { name: `${item.name} · $${item.price}`, exact: true }) });
        await card.getByRole('button', { name: '购买', exact: true }).click();
        await expect(card.getByRole('button', { name: '已购买', exact: true })).toBeDisabled();
    }
    expect(bought).toHaveLength(5);
    expect(self.dynamite).toBe(4);
    await page.getByRole('button', { name: '返回矿场', exact: true }).click();
    stable(before, await geometry(page));
    d.round++;
    self.nextBuffs = {};
    sample.seq++;
    socket!.send(JSON.stringify(sample));
    await page.getByRole('button', { name: '购买道具', exact: true }).click();
    await expect(page.getByRole('button', { name: '购买', exact: true })).toHaveCount(5);
    for (const button of await page.getByRole('button', { name: '购买', exact: true }).all()) await expect(button).toBeEnabled();
    await page.screenshot({ path: '/tmp/goldminer-feedback-shop.png' });
});

test('a claimed mole stays on the painted hook until delivery and clears immediately', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
        const state = window as unknown as { molePaint: { count: number; gap: number } };
        const prototype = CanvasRenderingContext2D.prototype;
        const clear = prototype.clearRect, line = prototype.lineTo, draw = prototype.drawImage, restore = prototype.restore;
        let tip = { x: 0, y: 0 }, center = { x: 0, y: 0 }, count = 0;
        prototype.clearRect = function(...args) { count = 0; return clear.apply(this, args); };
        prototype.lineTo = function(x, y) {
            if (this.strokeStyle === '#ffe333' && this.lineWidth === 4) tip = { x, y };
            return line.call(this, x, y);
        };
        prototype.drawImage = function(...args: Parameters<typeof draw>) {
            const [image, x, y, width, height] = args;
            if (image instanceof HTMLImageElement && /mole/.test(image.src)) {
                count++;
                center = { x: x + width / 2, y: y + height / 2 };
            }
            return draw.apply(this, args);
        };
        prototype.restore = function() {
            const value = restore.call(this);
            if (this.canvas.closest('.gm-canvas-host')) {
                const hook = JSON.parse(this.canvas.dataset.miningHooks || '{}')['preview-player'] ?? tip;
                state.molePaint = { count, gap: Math.hypot(hook.x - center.x, hook.y - center.y) };
            }
            return value;
        };
    });
    const sample: Envelope = structuredClone(fixtures.find((f: { key: string }) => f.key === 'play-1').view);
    const d = sample.view.goldminer.roomData, id = sample.view.goldminer.playerId, self = d.miners[id];
    const mole = d.minerals[0];
    d.minerals = [mole];
    mole.kind = 'mole';
    mole.owner = id;
    mole.baseX = 700;
    mole.x = self.x + Math.sin(.6) * 500;
    mole.y = self.y + Math.cos(.6) * 500;
    self.hook = { phase: 'return', length: 500, speed: 100, itemID: mole.id, angle: .6, idleAt: '0' };
    let socket: WebSocketRoute;
    await mount(page, sample, () => {}, ws => { socket = ws; });
    const paint = () => page.evaluate(() => (window as unknown as { molePaint: { count: number; gap: number } }).molePaint);
    await expect.poll(async () => (await paint())?.count).toBe(1);
    expect((await paint()).gap).toBeLessThan(.01);
    const before = await geometry(page);
    self.hook = { phase: 'swing', length: 48, speed: 0, itemID: 0, angle: .6, idleAt: '0' };
    mole.removed = true;
    sample.seq++;
    socket!.send(JSON.stringify(sample));
    await expect.poll(async () => (await paint()).count).toBe(0);
    await expect(page.getByRole('button', { name: '下钩', exact: true })).toBeEnabled();
    stable(before, await geometry(page));
});
