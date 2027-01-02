import { expect, test, type Page, type WebSocketRoute } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { GameSnapshot } from '../src/features/yahtzee/model/session';
import { installCompositionGame, type CompositionSnapshot } from './helpers/game-composition';

const raw = JSON.parse(readFileSync(new URL('../src/features/dev-preview/yahtzee-fixtures.json', import.meta.url), 'utf8')) as {
  play: GameSnapshot; roll: GameSnapshot; result: GameSnapshot;
};

type AudioWindow = Window & {
  soundPlays: string[];
  soundBuffers: Map<AudioBuffer, string>;
  soundContexts: Set<AudioContext>;
  soundGains: GainNode[];
  musicContexts: Set<AudioContext>;
};

async function trackAudio(page: Page) {
  await page.addInitScript(() => {
    const app = window as AudioWindow;
    app.soundPlays = []; app.soundBuffers = new Map(); app.soundContexts = new Set(); app.soundGains = [];
    app.musicContexts = new Set();
    const media = AudioContext.prototype.createMediaElementSource;
    AudioContext.prototype.createMediaElementSource = function (element) { app.musicContexts.add(this); return media.call(this, element); };
    const dataUrls = new WeakMap<ArrayBuffer, string>(), nativeFetch = window.fetch;
    window.fetch = async (...args) => {
      const response = await nativeFetch(...args);
      const input = args[0], url = input instanceof Request ? input.url : String(input);
      if (url.includes('/game-sounds/')) {
        const read = response.arrayBuffer.bind(response);
        response.arrayBuffer = async () => { const data = await read(); dataUrls.set(data, url); return data; };
      }
      return response;
    };
    const decode = AudioContext.prototype.decodeAudioData;
    AudioContext.prototype.decodeAudioData = function (data) {
      return decode.call(this, data).then(buffer => { app.soundBuffers.set(buffer, dataUrls.get(data) ?? 'unknown'); return buffer; });
    };
    const gain = AudioContext.prototype.createGain;
    AudioContext.prototype.createGain = function () {
      const node = gain.call(this); app.soundContexts.add(this); app.soundGains.push(node); return node;
    };
    const create = AudioContext.prototype.createBufferSource;
    AudioContext.prototype.createBufferSource = function () {
      const node = create.call(this), start = node.start;
      node.start = function (...args) {
        const url = this.buffer ? app.soundBuffers.get(this.buffer) : undefined;
        app.soundPlays.push(url?.split('/').at(-1) ?? 'unknown'); start.apply(this, args);
      };
      return node;
    };
  });
}

const sounds = (page: Page) => page.evaluate(() => (window as AudioWindow).soundPlays.filter(name => name !== 'ui-click.wav'));
const rects = (page: Page) => page.evaluate(() => Object.fromEntries(['.yz-dice-pane', '.yz-score-pane', '.yz-match-actions'].map(selector => {
  const box = document.querySelector(selector)!.getBoundingClientRect();
  return [selector, { x: box.x, y: box.y, width: box.width, height: box.height }];
})));
function stable(actual: Awaited<ReturnType<typeof rects>>, before: Awaited<ReturnType<typeof rects>>) {
  for (const [name, box] of Object.entries(actual)) for (const key of ['x', 'y', 'width', 'height'] as const) {
    expect(Math.abs(box[key] - before[name][key]), `${name} ${key}`).toBeLessThanOrEqual(1);
  }
}

for (const [width, height] of [[1440, 900], [393, 695]]) {
  test(`selected Yahtzee sounds follow real actions at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.clock.setFixedTime(new Date(Date.parse(raw.roll.roomData.turnDeadline!) - 95_000));
    await trackAudio(page);
    let data = structuredClone(raw.play), socket: WebSocketRoute | undefined;
    const own = data.playerId;
    data.roomData.playerOrder = [own];
    data.roomData.players = { [own]: data.roomData.players[own] };
    data.playerData = { [own]: data.playerData[own] };
    const envelope = () => ({ schemaVersion: 2, type: 'ROOM_SYNC', roomID: data.roomID, matchID: data.matchID, seq: data.seq, view: { yahtzee: data } });
    const game = await installCompositionGame(page, 'yahtzee', { playSnapshot: envelope() as unknown as CompositionSnapshot });
    game.startPlay();
    const commands: string[] = [];
    await page.routeWebSocket('**', channel => { socket = channel; channel.send(JSON.stringify(envelope())); channel.onMessage(message => commands.push(JSON.parse(String(message)).type)); });
    await page.goto(`/game/yahtzee/match?roomID=${game.roomID}`);
    await expect(page.getByTestId('roll-dice')).toBeEnabled();
    await page.waitForFunction(() => [...(window as AudioWindow).soundBuffers.values()].filter(url => url.includes('/yahtzee/')).length === 8);
    await page.mouse.click(5, 200, { delay: 30 });
    await page.waitForFunction(() => [...(window as AudioWindow).soundContexts].every(context => context.state === 'running'));
    await page.evaluate(() => { (window as AudioWindow).soundPlays = []; });
    const layout = await rects(page);
    const send = () => { data.seq += 1; data.roomData.phaseVersion += 1; socket!.send(JSON.stringify(envelope())); };
    const action = (kind: string, category = '', score = 0) => {
      data.roomData.activityLog.push({ ...raw.roll.roomData.activityLog[0], id: (data.roomData.activityLog.at(-1)?.id ?? 0) + 1,
        kind, category, score, playerID: own, turnNumber: data.roomData.turnNumber, rollCount: data.roomData.rollCount,
        dice: [...data.roomData.dice], held: [...data.roomData.held] });
    };
    for (const [index, category, score, cue] of [
      [0, 'chance', 11, 'pattern.wav'], [1, 'four-kind', 25, 'pattern-strong.wav'], [2, 'yahtzee', 50, 'yahtzee.wav'],
    ] as const) {
      await page.getByTestId('roll-dice').click();
      await expect.poll(() => sounds(page)).toContain(index % 2 ? 'roll-b.wav' : 'roll-a.wav');
      stable(await rects(page), layout);
      data.roomData.rollCount = 1; data.roomData.dice = index === 2 ? [5, 5, 5, 5, 5] : [3, 3, 3, 3, 1];
      data.roomData.scoreOptions = [{ category, score, yahtzeeBonus: 0, upperBonus: 0 }];
      action('roll'); send();
      await expect.poll(async () => (await sounds(page)).filter(name => name === 'land-full.wav').length).toBe(index + 1);
      await expect(page.locator('[data-dice-motion]')).toHaveAttribute('data-dice-motion', 'idle');
      if (index === 0) {
        for (const held of [true, false]) {
          await page.getByTestId('die-0').click(); data.roomData.held[0] = held; action('hold'); send();
          await expect(page.getByTestId('die-0')).toHaveAttribute('aria-pressed', String(held));
        }
        expect((await sounds(page)).filter(name => name === 'hold.wav')).toHaveLength(2);
      }
      if (width < 768) await page.getByRole('tab', { name: '组合区 7 项', exact: true }).click();
      await page.getByTestId(`score-${category}`).filter({ visible: true }).click();
      const before = await sounds(page);
      await page.getByTestId('confirm-score').click();
      expect(await sounds(page)).toEqual(before);
      stable(await rects(page), layout);
      data.playerData[own].scores[category] = score;
      data.playerData[own].summary.total += score; data.playerData[own].summary.lower += score; data.playerData[own].summary.filled += 1;
      action('score', category, score);
      data.roomData.turnNumber += 1; data.roomData.rollCount = 0; data.roomData.dice = [0, 0, 0, 0, 0]; data.roomData.held = [false, false, false, false, false]; data.roomData.scoreOptions = [];
      send();
      await expect.poll(() => sounds(page)).toContain(cue);
      const count = (await sounds(page)).length; socket!.send(JSON.stringify(envelope()));
      await page.waitForTimeout(50); expect((await sounds(page)).length).toBe(count);
      stable(await rects(page), layout);
    }
    data.roomData.gameStatus = 'end';
    data.result = { winnerIDs: [own], ranks: { [own]: 1 }, breakdown: { [own]: data.playerData[own].summary }, reason: 'complete' };
    send();
    await expect.poll(() => sounds(page)).toContain('victory.wav');
    await expect(page.getByRole('button', { name: '回顾完整计分卡' })).toBeVisible();
    send();
    await page.getByRole('button', { name: '回顾完整计分卡' }).click();
    await page.getByRole('button', { name: '返回结算' }).click();
    expect((await sounds(page)).filter(name => name === 'victory.wav')).toHaveLength(1);
    expect(new Set(await sounds(page))).toEqual(new Set(['roll-a.wav', 'roll-b.wav', 'land-full.wav', 'hold.wav', 'pattern.wav', 'pattern-strong.wav', 'yahtzee.wav', 'victory.wav']));
    expect(await page.evaluate(() => { const app = window as AudioWindow; return [...app.soundContexts].filter(context => !app.musicContexts.has(context)).length; })).toBe(1);
    expect(await page.evaluate(() => { const app = window as AudioWindow; return app.soundGains.filter(gain => !app.musicContexts.has(gain.context as AudioContext)).every(gain => Math.abs(gain.gain.value - .3) < 1e-6); })).toBe(true);
    expect(commands.filter(command => command === 'game_roll_dice')).toHaveLength(3);
  });
}
