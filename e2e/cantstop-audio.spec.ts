import { expect, test, type Page, type WebSocketRoute } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { GameSnapshot } from '../src/features/cantstop/model/session';
import { installCompositionGame, type CompositionSnapshot } from './helpers/game-composition';

const states = JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-states.json', import.meta.url), 'utf8')) as Record<string, { phase: string; view: CompositionSnapshot }[]>;
const source = (phase: string) => structuredClone(states.cantstop.find(state => state.phase === phase)!.view);
type AudioWindow = Window & { plays: string[]; buffers: Map<AudioBuffer, string>; contexts: Set<AudioContext>; gains: GainNode[]; musicContexts: Set<AudioContext> };
async function trackAudio(page: Page) {
  await page.addInitScript(() => {
    const app = window as AudioWindow;
    app.plays = []; app.buffers = new Map(); app.contexts = new Set(); app.gains = [];
    app.musicContexts = new Set();
    const media = AudioContext.prototype.createMediaElementSource;
    AudioContext.prototype.createMediaElementSource = function (element) { app.musicContexts.add(this); return media.call(this, element); };
    const urls = new WeakMap<ArrayBuffer, string>(), nativeFetch = window.fetch;
    window.fetch = async (...args) => {
      const response = await nativeFetch(...args), input = args[0], url = input instanceof Request ? input.url : String(input);
      if (url.includes('/game-sounds/')) {
        const read = response.arrayBuffer.bind(response);
        response.arrayBuffer = async () => { const data = await read(); urls.set(data, url); return data; };
      }
      return response;
    };
    const decode = AudioContext.prototype.decodeAudioData;
    AudioContext.prototype.decodeAudioData = function (data) {
      return decode.call(this, data).then(buffer => { app.buffers.set(buffer, urls.get(data) ?? 'unknown'); return buffer; });
    };
    const gain = AudioContext.prototype.createGain;
    AudioContext.prototype.createGain = function () { const node = gain.call(this); app.contexts.add(this); app.gains.push(node); return node; };
    const create = AudioContext.prototype.createBufferSource;
    AudioContext.prototype.createBufferSource = function () {
      const node = create.call(this), start = node.start;
      node.start = function (...args) { app.plays.push(this.buffer ? app.buffers.get(this.buffer)?.split('/').at(-1) ?? 'unknown' : 'unknown'); start.apply(this, args); };
      return node;
    };
  });
}
const sounds = (page: Page) => page.evaluate(() => (window as AudioWindow).plays.filter(name => name !== 'ui-click.wav'));
const rectangles = (page: Page) => page.evaluate(() => Object.fromEntries(['.cs-route-board', '.cs-decision-panel', '.cs-decision-controls'].map(selector => {
  const r = document.querySelector(selector)!.getBoundingClientRect(); return [selector, { x: r.x, y: r.y, width: r.width, height: r.height }];
})));
function stable(actual: Awaited<ReturnType<typeof rectangles>>, before: Awaited<ReturnType<typeof rectangles>>) {
  for (const [name, box] of Object.entries(actual)) for (const key of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(box[key] - before[name][key]), `${name} ${key}`).toBeLessThanOrEqual(1);
}

for (const [width, height, reduced] of [[320, 568, false], [390, 844, true], [1440, 900, false], [2560, 1440, false]] as const) {
  test(`Can’t Stop audio and stable scene at ${width}×${height}, reduced=${reduced}`, async ({ page }) => {
    await page.setViewportSize({ width, height }); await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    await trackAudio(page);
    const first = source('roll'), data = Object.values(first.view)[0] as unknown as GameSnapshot;
    data.seq = first.seq = 10; data.roomData.activityLog = []; data.roomData.pairingOptions = []; data.roomData.dice = [];
    const own = data.playerId, peer = data.roomData.playerOrder.find(id => id !== own)!;
    const envelope = () => ({ ...first, seq: data.seq, view: { cantstop: data } });
    const fixture = await installCompositionGame(page, 'cantstop', { playSnapshot: envelope() as unknown as CompositionSnapshot }); fixture.startPlay();
    let socket: WebSocketRoute | undefined;
    const commands: string[] = [];
    await page.routeWebSocket('**', channel => { socket = channel; channel.send(JSON.stringify(envelope())); channel.onMessage(message => commands.push(JSON.parse(String(message)).type)); });
    await page.goto(`/game/cantstop/match?roomID=${fixture.roomID}`);
    await expect(page.getByTestId('cantstop-roll')).toBeEnabled(); await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => [...(window as AudioWindow).buffers.values()].filter(url => /\/(yahtzee|cantstop)\//.test(url)).length === 9);
    await page.mouse.click(5, 200, { delay: 30 });
    await page.waitForFunction(() => [...(window as AudioWindow).contexts].every(context => context.state === 'running'));
    await page.evaluate(() => { (window as AudioWindow).plays = []; });
    const layout = await rectangles(page);
    const send = () => { data.seq += 1; socket!.send(JSON.stringify(envelope())); };
    const action = (kind: 'roll' | 'advance' | 'bank' | 'bust' | 'nextTurn', gain = 0, columns: number[] = []) => {
      const entry = { id: (data.roomData.activityLog.at(-1)?.id ?? 0) + 1, kind, gain, columns, playerID: data.roomData.currentPlayer,
        turnNumber: data.roomData.turnNumber, rollNumber: data.roomData.rollNumber, automatic: false };
      data.roomData.activityLog.push(entry); data.roomData.lastAction = entry;
    };
    const choose = () => {
      data.roomData.rollNumber += 1; data.roomData.gameStatus = 'choose'; data.roomData.dice = [3, 2, 2, 1];
      data.roomData.pairingOptions = (Object.values(source('choose').view)[0] as unknown as GameSnapshot).roomData.pairingOptions; action('roll'); send();
    };
    const nextTurn = (player: string) => {
      action('nextTurn'); data.roomData.turnNumber += 1; data.roomData.rollNumber = 0; data.roomData.gameStatus = 'roll';
      data.roomData.currentPlayer = player; data.roomData.runners = {}; data.roomData.dice = []; data.roomData.pairingOptions = []; data.roomData.turnGain = 0; send();
    };
    await page.getByTestId('cantstop-roll').click(); await expect.poll(() => sounds(page)).toEqual(['roll-a.wav']);
    stable(await rectangles(page), layout); choose();
    await expect.poll(() => sounds(page)).toEqual(['roll-a.wav', 'land-full.wav']);
    stable(await rectangles(page), layout);
    const option = page.getByTestId('cantstop-option-0'); await option.click();
    await expect.poll(() => sounds(page)).toEqual(['roll-a.wav', 'land-full.wav', 'hold.wav']);
    await option.click(); await option.hover(); expect((await sounds(page)).filter(name => name === 'hold.wav')).toHaveLength(1);
    stable(await rectangles(page), layout);
    await page.getByTestId('cantstop-advance').click();
    expect(await sounds(page)).toEqual(['roll-a.wav', 'land-full.wav', 'hold.wav']); stable(await rectangles(page), layout);
    data.roomData.gameStatus = 'decide'; data.roomData.runners = { 3: 1, 5: 1 }; data.roomData.turnGain = 2; data.roomData.pairingOptions = []; action('advance', 2, [3, 5]); send();
    await expect.poll(() => sounds(page)).toContain('advance.wav');
    await page.getByTestId('cantstop-bank').click(); expect((await sounds(page)).includes('pattern.wav')).toBe(false);
    data.playerData[own].savedProgress = { 3: 1, 5: 1 }; data.playerData[own].savedStepCount = 2;
    data.roomData.runners = {}; data.roomData.dice = []; data.roomData.gameStatus = 'banked'; action('bank', 2); send();
    await expect.poll(() => sounds(page)).toContain('pattern.wav'); stable(await rectangles(page), layout);
    const bankSounds = await sounds(page); socket!.send(JSON.stringify(envelope())); await page.waitForTimeout(50); expect(await sounds(page)).toEqual(bankSounds);

    nextTurn(peer); await expect(page.getByRole('button', { name: /的回合$/ })).toBeDisabled();
    choose(); await expect.poll(() => sounds(page)).toContain('roll-b.wav');
    await expect.poll(async () => (await sounds(page)).filter(name => name === 'land-full.wav').length).toBe(2);
    data.roomData.gameStatus = 'decide'; data.roomData.runners = { 3: 5 }; data.roomData.turnGain = 5; action('advance', 5, [3]); send();
    await expect.poll(async () => (await sounds(page)).filter(name => name === 'advance.wav').length).toBe(2);
    data.roomData.gameStatus = 'banked'; data.roomData.runners = {}; data.roomData.dice = []; data.roomData.claimedBy = { 3: peer };
    data.playerData[peer].savedProgress = { 3: 5 }; data.playerData[peer].claimedColumns = [3]; action('bank', 5, [3]); send();
    await expect.poll(() => sounds(page)).toContain('pattern-strong.wav'); stable(await rectangles(page), layout);

    nextTurn(own); await expect(page.getByTestId('cantstop-roll')).toBeEnabled(); await page.getByTestId('cantstop-roll').click();
    data.roomData.rollNumber += 1; data.roomData.gameStatus = 'bust'; data.roomData.lostGain = 0; action('roll'); action('bust'); send();
    await expect.poll(() => sounds(page)).toContain('bust.wav'); await page.waitForTimeout(800);
    expect((await sounds(page)).filter(name => name === 'land-full.wav')).toHaveLength(2); stable(await rectangles(page), layout);

    nextTurn(own); await expect(page.getByTestId('cantstop-roll')).toBeEnabled();
    choose(); await expect.poll(async () => (await sounds(page)).filter(name => name === 'land-full.wav').length).toBe(3);
    data.roomData.gameStatus = 'decide'; data.roomData.runners = { 2: 3, 11: 5, 12: 3 }; data.roomData.turnGain = 11; action('advance', 11, [2, 11, 12]); send();
    await expect(page.getByTestId('cantstop-bank')).toBeEnabled(); await page.getByTestId('cantstop-bank').click();
    data.result = { ...(Object.values(source('end').view)[0] as unknown as GameSnapshot).result!, winnerID: own, claimedColumns: [2, 11, 12] };
    data.roomData.claimedBy = { ...data.roomData.claimedBy, 2: own, 11: own, 12: own }; data.roomData.gameStatus = 'end'; data.roomData.runners = {}; data.roomData.dice = []; action('bank', 11, [2, 11, 12]); send();
    await expect.poll(() => sounds(page)).toContain('victory.wav');
    await page.getByRole('button', { name: '查看终局棋盘', exact: true }).first().click();
    await expect(page.getByTestId('cantstop-play')).toBeVisible();
    send();
    expect((await sounds(page)).filter(name => name === 'victory.wav')).toHaveLength(1);
    expect(new Set(await sounds(page))).toEqual(new Set(['roll-a.wav', 'roll-b.wav', 'land-full.wav', 'hold.wav', 'advance.wav', 'pattern.wav', 'pattern-strong.wav', 'bust.wav', 'victory.wav']));
    expect(await page.evaluate(() => { const app = window as AudioWindow; return [...app.contexts].filter(context => !app.musicContexts.has(context)).length; })).toBe(1);
    expect(await page.evaluate(() => { const app = window as AudioWindow; return app.gains.filter(gain => !app.musicContexts.has(gain.context as AudioContext)).every(gain => Math.abs(gain.gain.value - .3) < 1e-6); })).toBe(true);
    expect(commands.filter(command => command === 'game_roll_dice')).toHaveLength(2);
  });
}
