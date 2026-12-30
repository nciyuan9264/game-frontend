import { expect, test } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import type { GameSnapshot } from '../src/features/azul/model/session';

const states = JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-states.json', import.meta.url), 'utf8')) as { azul: { key: string; view: { view: { azul: Pick<GameSnapshot, 'roomData'> } } }[] };

const round = states.azul.find(state => state.key === 'round_result')!.view.view.azul;
const drafting = states.azul.find(state => state.key === 'drafting')!.view.view.azul;
const path = (state: string, long = false) => `/game/azul/match?__preview=1&game=azul&scene=ui-state&state=${state}&roomID=PREVIEW-AZUL&controls=0${long ? '&long=1' : ''}`;

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 800 }, { width: 390, height: 844 }, { width: 1024, height: 768 }, { width: 1440, height: 900 }, { width: 2560, height: 1440 }]) {
  test('Azul round review scrolls without moving chrome at ' + viewport.width, async ({ page }) => {
    await page.setViewportSize(viewport); await page.goto(path('round_result'));
    const review = page.getByRole('region', { name: '轮末上墙与计分', exact: true });
    await expect(review.locator('.az-round-card')).toHaveCount(round.roomData.playerOrder.length);
    for (const [index, id] of round.roomData.playerOrder.entries()) {
      const result = round.roomData.roundResults[id as keyof typeof round.roomData.roundResults];
      await expect(review.locator('.az-round-card').nth(index).getByLabel(result.before + ' 分变为 ' + result.after + ' 分')).toBeVisible();
    }
    const topbar = page.locator('[data-game-match-topbar]'), action = page.locator('[data-game-board-actions]');
    await page.evaluate(() => document.fonts.ready);
    const before = { header: await topbar.boundingBox(), action: await action.boundingBox() };
    const firstCard = review.locator('.az-round-card').first();
    await expect(firstCard.locator('.az-round-totals dt')).toHaveCount(3);
    await firstCard.locator('.az-round-moves > summary').click();
    await expect(firstCard.getByRole('table', { name: '逐行上墙得分' })).toBeVisible();
    await page.locator('.az-player-strip > button').nth(1).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await review.focus(); await page.keyboard.press('End');
    const last = review.locator('.az-round-card').last(); await last.scrollIntoViewIfNeeded();
    await expect(last.locator('h3')).toBeInViewport();
    expect(await topbar.boundingBox()).toEqual(before.header); expect(await action.boundingBox()).toEqual(before.action);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await expect(page.getByRole('button', { name: '开始下一轮' })).toBeVisible();
    await page.screenshot({ path: test.info().outputPath('round.png') });
  });
}

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 800 }, { width: 390, height: 844 }]) {
  test('Azul line selection keeps the action and board stable at ' + viewport.width, async ({ page }) => {
    await page.setViewportSize(viewport); await page.goto(path('drafting'));
    const group = drafting.roomData.legalMoves.find(move => move.count >= 3 && move.source >= 0)!;
    const colors = ['蓝砖', '黄砖', '红砖', '黑砖', '白砖'];
    await page.getByRole('button', { name: '查看工坊 ' + (group.source + 1), exact: true }).click();
    await page.getByRole('button', { name: '工坊 ' + (group.source + 1) + ' 拿' + colors[group.color], exact: true }).click();
    const footer = page.locator('[data-game-board-actions]'), board = page.locator('.az-player-board');
    const before = { footer: await footer.boundingBox(), board: await board.boundingBox() }, samples = [];
    for (const row of [0, 2, -1, 4]) {
      await page.getByRole('button', { name: row < 0 ? '全部放入地板行' : '放入第 ' + (row + 1) + ' 行', exact: true }).click();
      const move = drafting.roomData.legalMoves.find(option => option.source === group.source && option.color === group.color && option.row === row)!;
      await expect(board.locator('.az-floor-note')).toHaveText(move.overflow > 0 ? '溢出 ' + move.overflow + ' 块' : '无溢出');
      expect(await footer.boundingBox()).toEqual(before.footer); expect(await board.boundingBox()).toEqual(before.board);
      samples.push(await footer.boundingBox());
    }
    await expect(board.locator('.az-floor')).toBeInViewport();
    expect((await page.getByRole('button', { name: '确认拿砖 · 第 5 行', exact: true }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await writeFile(test.info().outputPath('geometry.json'), JSON.stringify({ viewport, before, samples }));
  });
}

test('Azul round review follows height tiers at exact boundaries', async ({ page }) => {
  for (const height of [640, 641, 760, 761]) {
    await page.setViewportSize({ width: 390, height }); await page.goto(path('round_result'));
    await expect(page.locator('.az-player-board')).toBeVisible();
    await expect(page.getByRole('button', { name: '开始下一轮' })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);
  }
});

test('Azul round long names and enlarged text remain accessible inside the module', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 }); await page.goto(path('round_result', true));
  const review = page.getByRole('region', { name: '轮末上墙与计分', exact: true });
  await expect(review).toBeVisible();
  await review.locator('.az-round-summary').evaluate(node => { (node as HTMLElement).style.fontSize = '28px'; });
  const last = review.locator('.az-round-card').last().locator('h3'); await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport(); await expect(page.getByRole('button', { name: '开始下一轮' })).toBeInViewport();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
});
