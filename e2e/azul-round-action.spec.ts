import { expect, test } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import type { GameSnapshot } from '../src/features/azul/model/session';

const states = JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-states.json', import.meta.url), 'utf8')) as { azul: { key: string; view: { view: { azul: Pick<GameSnapshot, 'roomData'> } } }[] };

const round = states.azul.find(state => state.key === 'round_result')!.view.view.azul;
const drafting = states.azul.find(state => state.key === 'drafting')!.view.view.azul;
const path = (state: string, long = false) => `/game/azul/match?__preview=1&game=azul&scene=ui-state&state=${state}&roomID=PREVIEW-AZUL&controls=0${long ? '&long=1' : ''}`;

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 800 }, { width: 390, height: 844 }, { width: 1024, height: 768 }, { width: 1440, height: 900 }, { width: 2560, height: 1440 }]) {
  test(`Azul round review scrolls without moving chrome at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto(path('round_result'));
    const review = page.getByRole('region', { name: '轮末上墙与计分', exact: true });
    await expect(review).toBeVisible();
    await expect(review.locator('.az-round-card')).toHaveCount(round.roomData.playerOrder.length);
    for (const [index, id] of round.roomData.playerOrder.entries()) {
      const result = round.roomData.roundResults[id as keyof typeof round.roomData.roundResults];
      await expect(review.locator('.az-round-card').nth(index).getByLabel(`${result.before} 分变为 ${result.after} 分`)).toBeVisible();
    }
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: test.info().outputPath(`round-overview-${viewport.width}.png`) });
    const inspect = review.getByRole('button', { name: /查看.*的墙面/ }).first();
    await inspect.click();
    const dialog = page.getByRole('dialog', { name: '同桌的作品', exact: true });
    await expect(dialog.locator('.az-player-board')).toBeVisible();
    await dialog.getByRole('button', { name: '关闭面板', exact: true }).click();
    await expect(review).toBeVisible();
    const topbar = page.locator('[data-game-match-topbar]');
    await expect(topbar).toBeVisible();
    const next = page.getByRole('button', { name: '开始下一轮', exact: true });
    const before = { header: await topbar.boundingBox(), action: await next.boundingBox() };
    const artwork = review.locator('.az-round-artwork');
    expect(await artwork.evaluate(element => (element as HTMLDetailsElement).open)).toBe(viewport.width >= 768 || viewport.height >= 761);
    if (!await artwork.evaluate(element => (element as HTMLDetailsElement).open)) await artwork.locator('summary').click();
    for (const details of await review.locator('.az-round-moves > summary').all()) await details.click();
    const overflow = await review.evaluate(element => element.scrollHeight - element.clientHeight);
    expect(overflow).toBeGreaterThan(0);
    await review.focus();
    await page.keyboard.press('End');
    await expect.poll(() => review.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
    const lastCard = review.locator('.az-round-card').last();
    await lastCard.scrollIntoViewIfNeeded();
    const ownerBounds = await review.boundingBox(); const cardBounds = await lastCard.boundingBox();
    expect(cardBounds!.y).toBeGreaterThanOrEqual(ownerBounds!.y - 1);
    expect(cardBounds!.y + cardBounds!.height).toBeLessThanOrEqual(ownerBounds!.y + ownerBounds!.height + 1);
    await expect(next).toBeVisible();
    const after = { header: await topbar.boundingBox(), action: await next.boundingBox(), scrollTop: await review.evaluate(element => element.scrollTop) };
    expect(after.header).toEqual(before.header);
    expect(after.action).toEqual(before.action);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: test.info().outputPath(`round-${viewport.width}.png`) });
    await writeFile(test.info().outputPath('geometry.json'), JSON.stringify({ viewport, before, after, overflow }, null, 2));
  });
}

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 800 }, { width: 390, height: 844 }]) {
  test(`Azul line selection keeps the action height stable at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto(path('drafting'));
    const group = drafting.roomData.legalMoves.find(move => move.count >= 3 && move.source >= 0)!;
    const colors = ['蓝砖', '黄砖', '红砖', '黑砖', '白砖'];
    await page.getByRole('button', { name: `查看工坊 ${group.source + 1}`, exact: true }).click();
    await page.getByRole('button', { name: `工坊 ${group.source + 1} 拿${colors[group.color]}`, exact: true }).click();
    const footer = page.locator('[data-game-match-actions] .az-mobile-action');
    const samples = [await footer.boundingBox()];
    const boardHeights = [(await page.locator('.az-player-board').boundingBox())!.height];
    const board = page.locator('.az-player-board');
    for (const row of [0, 2, -1, 4]) {
      const target = row < 0 ? '全部放入地板行' : `放入第 ${row + 1} 行`;
      await page.getByRole('button', { name: target, exact: true }).click();
      const move = drafting.roomData.legalMoves.find(option => option.source === group.source && option.color === group.color && option.row === row)!;
      await expect(board.locator('.az-floor-note')).toHaveText(move.overflow > 0 ? `溢出 ${move.overflow} 块` : '无溢出');
      await expect(footer).not.toContainText('溢出');
      samples.push(await footer.boundingBox());
      boardHeights.push((await board.boundingBox())!.height);
      if (row === 0) await page.screenshot({ path: test.info().outputPath(`placement-overflow-${viewport.width}.png`) });
    }
    expect(Math.max(...samples.map(sample => sample!.height)) - Math.min(...samples.map(sample => sample!.height))).toBeLessThanOrEqual(.5);
    expect(Math.max(...samples.map(sample => sample!.y)) - Math.min(...samples.map(sample => sample!.y))).toBeLessThanOrEqual(.5);
    expect(Math.max(...boardHeights) - Math.min(...boardHeights)).toBeLessThanOrEqual(.5);
    const mainAction = footer.getByRole('button', { name: '确认拿砖 · 第 5 行', exact: true });
    expect((await mainAction.boundingBox())!.x).toBeGreaterThanOrEqual(8);
    const owner = page.locator('[data-game-scroll-region="azul-placement-board"]');
    await owner.focus(); await page.keyboard.press('End');
    const floor = page.getByRole('button', { name: '全部放入地板行', exact: true });
    const floorBox = await floor.boundingBox(); const footerBox = await footer.boundingBox();
    expect(floorBox!.y + floorBox!.height).toBeLessThanOrEqual(footerBox!.y + .5);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.screenshot({ path: test.info().outputPath(`placement-${viewport.width}.png`) });
    await writeFile(test.info().outputPath('geometry.json'), JSON.stringify({ viewport, samples }, null, 2));
  });
}

test('Azul round review follows height tiers at the exact boundaries', async ({ page }) => {
  for (const height of [640, 641, 760, 761]) {
    await page.setViewportSize({ width: 390, height });
    await page.goto(path('round_result'));
    const review = page.getByRole('region', { name: '轮末上墙与计分', exact: true });
    await expect(review).toBeVisible();
    expect(await review.locator('.az-round-artwork').evaluate(element => (element as HTMLDetailsElement).open)).toBe(height >= 761);
    await expect(page.getByRole('button', { name: '开始下一轮', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);
  }
});

test('Azul round long names and doubled text remain accessible inside the module', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(path('round_result', true));
  const review = page.getByRole('region', { name: '轮末上墙与计分', exact: true });
  await expect(review).toBeVisible();
  await page.evaluate(() => {
    const elements = [...document.querySelectorAll<HTMLElement>('[data-game-match-viewport] h2,[data-game-match-viewport] h3,[data-game-match-viewport] p,[data-game-match-viewport] small,[data-game-match-viewport] span,[data-game-match-viewport] strong,[data-game-match-viewport] dt,[data-game-match-viewport] dd,[data-game-match-viewport] summary,[data-game-match-viewport] th,[data-game-match-viewport] td,[data-game-match-viewport] button')];
    const sizes = elements.map(element => parseFloat(getComputedStyle(element).fontSize));
    elements.forEach((element, index) => { element.style.fontSize = `${sizes[index] * 2}px`; });
  });
  await review.focus(); await page.keyboard.press('End');
  await expect.poll(() => review.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  await expect(page.getByRole('button', { name: '开始下一轮', exact: true })).toBeVisible();
  const lastName = review.locator('.az-round-card').last().locator('h3');
  await lastName.scrollIntoViewIfNeeded();
  await expect(lastName).toBeInViewport();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: test.info().outputPath('round-text-200.png') });
});
