import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { GoldMinerRoomView } from '../src/api/generated/game-platform';

const fixtures = JSON.parse(readFileSync(new URL('../src/features/dev-preview/goldminer-fixtures.json', import.meta.url), 'utf8'));
type Frame = { seq: number; matchID: string; view: { goldminer: GoldMinerRoomView } };

for (const [width, height] of [[390, 844], [1440, 900]]) {
    test(`a claimed mineral stays visible through a skipped remote drop at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        const frame: Frame = structuredClone(fixtures.find((f: { key: string }) => f.key === 'play-1').view);
        const d = frame.view.goldminer.roomData, self = frame.view.goldminer.playerId, owner = d.playerOrder[1];
        const mineral = d.minerals[0], miner = d.miners[owner];
        d.minerals = [mineral];
        mineral.kind = 'small'; mineral.owner = ''; mineral.removed = false;
        mineral.x = miner.x + Math.sin(.8) * 350; mineral.y = miner.y + Math.cos(.8) * 350;
        d.serverTime = new Date().toISOString(); d.roundStart = d.serverTime;
        d.turnDeadline = new Date(Date.now() + 60000).toISOString();
        for (const p of Object.values(d.miners)) p.hook = { phase: 'swing', length: 48, speed: 0, itemID: 0, angle: 0, idleAt: '0' };
        await page.route('**/pam-api/**', route => {
            const profile = new URL(route.request().url()).pathname.endsWith('/auth/profile');
            return route.fulfill({ json: { status_code: 200, message: 'ok', data: profile
                ? { user_id: self, display_name: '矿友', roles: ['player'] }
                : { roomID: 'PREVIEW-GOLDMINER', gameType: 'goldminer', currentMatchID: frame.matchID,
                    maxPlayers: 8, ownerPlayerID: self, visibility: 'private', players: [], metrics: { goldminer: { progressCurrent: 0, progressTotal: 8 } } },
            } });
        });
        await page.addInitScript(initial => {
            const state = window as unknown as { goldPaintCount: number; emitMiningSnapshot: (frame: unknown) => void };
            const sockets = new Set<MiningSocket>();
            class MiningSocket {
                static readonly OPEN = 1;
                static readonly CLOSED = 3;
                readyState = MiningSocket.OPEN;
                onmessage: ((event: MessageEvent) => void) | null = null;
                onclose: (() => void) | null = null;
                onerror: (() => void) | null = null;
                constructor() {
                    sockets.add(this);
                    const data = initial.view.goldminer.roomData;
                    data.serverTime = new Date().toISOString(); data.roundStart = data.serverTime;
                    data.turnDeadline = new Date(Date.now() + 60000).toISOString();
                    setTimeout(() => this.onmessage?.(new MessageEvent('message', { data: JSON.stringify(initial) })), 0);
                }
                send() {}
                close() { this.readyState = MiningSocket.CLOSED; sockets.delete(this); this.onclose?.(); }
            }
            window.WebSocket = MiningSocket as unknown as typeof WebSocket;
            state.emitMiningSnapshot = frame => {
                for (const socket of sockets) socket.onmessage?.(new MessageEvent('message', { data: JSON.stringify(frame) }));
            };
            const prototype = CanvasRenderingContext2D.prototype;
            const clear = prototype.clearRect, draw = prototype.drawImage;
            prototype.clearRect = function(...args) {
                if (this.canvas.closest('.gm-canvas-host')) state.goldPaintCount = 0;
                return clear.apply(this, args);
            };
            prototype.drawImage = function(...args: Parameters<typeof draw>) {
                if (this.canvas.closest('.gm-canvas-host') && args[0] instanceof HTMLImageElement && args[3] === initial.view.goldminer.roomData.minerals[0].radius * 2)
                    state.goldPaintCount++;
                return draw.apply(this, args);
            };
        }, frame);
        const send = async () => {
            d.serverTime = new Date().toISOString(); frame.seq++;
            frame.view.goldminer.seq = frame.seq; d.phaseVersion++;
            await page.evaluate(frame => (window as unknown as { emitMiningSnapshot: (frame: unknown) => void }).emitMiningSnapshot(frame), frame);
        };
        await page.goto('/game/goldminer/match?roomID=PREVIEW-GOLDMINER');
        const canvas = page.locator('canvas');
        await expect(canvas).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        await expect.poll(() => page.evaluate(() => (window as unknown as { goldPaintCount: number }).goldPaintCount)).toBe(1);
        const geometry = () => page.evaluate(() => ['[data-game-board-area]', '[data-game-board-actions]'].map(selector => {
            const r = document.querySelector(selector)!.getBoundingClientRect(); return [r.x, r.y, r.width, r.height];
        }));
        const before = await geometry(), money = d.miners[self].money;
        // The first authority packet is already a grab; the buffered hook must replay the missed extension.
        miner.hook = { phase: 'return', length: 320, speed: 100, itemID: mineral.id, angle: .8, idleAt: '0' };
        mineral.owner = owner; mineral.x = miner.x + Math.sin(.8) * 320; mineral.y = miner.y + Math.cos(.8) * 320;
        d.roundName = 'snapshot accepted';
        await send();
        await expect(page.locator('.gm-status')).toContainText('snapshot accepted');
        const samples = await canvas.evaluate(async (node, { owner, itemID }) => {
            const samples: { phase?: string; carried?: number; visible: boolean; count: number }[] = [];
            const start = performance.now();
            while (performance.now() - start < 2400) {
                await new Promise(requestAnimationFrame);
                const hooks = JSON.parse(node.dataset.miningHooks || '{}'), items = JSON.parse(node.dataset.miningMinerals || '{}');
                samples.push({ phase: hooks[owner]?.phase, carried: hooks[owner]?.itemID,
                    visible: !!items[itemID], count: (window as unknown as { goldPaintCount: number }).goldPaintCount });
            }
            return samples;
        }, { owner, itemID: mineral.id });
        await test.info().attach('mineral-visibility-frames', { body: JSON.stringify(samples), contentType: 'application/json' });
        expect(samples.some(sample => sample.phase === 'extend')).toBe(true);
        expect(samples.some(sample => sample.carried === mineral.id)).toBe(true);
        expect(samples.every(sample => sample.visible && sample.count === 1)).toBe(true);
        expect(d.miners[self].money).toBe(money);
        miner.hook = { ...miner.hook, phase: 'swing', length: 48, itemID: 0, idleAt: String(Date.now()) };
        mineral.removed = true; await send();
        await expect.poll(() => page.evaluate(() => (window as unknown as { goldPaintCount: number }).goldPaintCount)).toBe(0);
        const after = await geometry();
        for (let i = 0; i < before.length; i++) for (let j = 0; j < 4; j++)
            expect(Math.abs(before[i][j] - after[i][j])).toBeLessThanOrEqual(1);
    });
}
