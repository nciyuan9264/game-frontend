import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { installCompositionGame } from './helpers/game-composition';
import { statePreviewPath } from '../src/features/dev-preview/config';
import type { GameKey } from '../src/features/home/model/gameCatalog';
const states = JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-states.json', import.meta.url), 'utf8'));
test.describe.configure({ mode: 'parallel' });
async function openResult(page: Parameters<typeof installCompositionGame>[0], game: GameKey) {
  if (process.env.PLAYWRIGHT_PRODUCTION === '1') {
    const transport = await installCompositionGame(page, game, { playSnapshot: states[game].find((s: { key: string }) => s.key === 'end').view });
    transport.startPlay(); await page.goto('/game/' + game + '/match?roomID=' + transport.roomID);
  } else await page.goto(statePreviewPath(game, 'end'));
  await expect(page.locator('[data-game-final-result]')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
for (const [width, height] of [[320,568],[360,800],[390,844],[390,640],[767,844],[768,844],[1024,768],[1440,900],[2560,1440]]) {
  test('Seven Wonders result composition at ' + width + '×' + height, async ({page}, info) => {
    await page.setViewportSize({width,height}); await openResult(page, 'sevenwonders');
    const root = page.locator('[data-game-final-result]');
    await expect(root).toHaveAttribute('data-game-final-result-presentation','standard');
    const rows = root.locator('[data-game-final-result-player]');
    await expect(rows).toHaveCount(2);
    const geometry = await rows.evaluateAll(elements => elements.map(e => {
      const avatar=e.querySelector('[data-game-avatar]')!.getBoundingClientRect();
      const rank=e.firstElementChild!.getBoundingClientRect(),value=e.lastElementChild!.getBoundingClientRect();
      const name=e.children[2].getBoundingClientRect(),bounds=e.getBoundingClientRect();
      return {avatarWidth:avatar.width,avatarHeight:avatar.height,height:bounds.height,nameRight:name.right,valueLeft:value.left,rankRight:rank.right,avatarLeft:avatar.left};
    }));
    for(const row of geometry) {
      expect(row.avatarWidth).toBeCloseTo(row.avatarHeight,0);expect(row.height).toBeGreaterThanOrEqual(64);
      expect(row.nameRight).toBeLessThanOrEqual(row.valueLeft-6);expect(row.rankRight).toBeLessThanOrEqual(row.avatarLeft-6);
    }
    const footer=root.locator('[data-game-final-result-actions]'), before=await footer.boundingBox();
    const allocation=await root.evaluate(e=>({height:e.getBoundingClientRect().height,hostHeight:e.closest('[data-game-shell-content]')!.clientHeight,bottom:e.getBoundingClientRect().bottom,padding:parseFloat(getComputedStyle(e).paddingBottom)}));
    if(width<768)expect(allocation.height).toBeCloseTo(allocation.hostHeight,0);
    expect(before!.y+before!.height).toBeCloseTo(allocation.bottom-allocation.padding,0);
    for(const button of await footer.getByRole('button').all()) {
      await expect(button).toBeInViewport({ratio:1});expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    const owner=root.locator('[data-game-scroll-region="final-result-body"]');
    await owner.focus();await page.keyboard.press('End');
    await expect(root.locator('[data-game-result-score-total]')).toBeInViewport();
    expect(await footer.boundingBox()).toEqual(before);
    expect(await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    await info.attach('geometry.json',{body:JSON.stringify(geometry),contentType:'application/json'});
    await page.screenshot({path:info.outputPath('result.png')});
    await footer.getByRole('button',{name:'查看文明牌桌',exact:true}).click();
    await expect(page.locator('[data-game-match-viewport]')).toBeVisible();
    await page.getByRole('button',{name:'返回结算',exact:true}).click();
    await expect(root).toBeVisible();
  });
}
test('Seven Wonders large text keeps the detail owner and actions reachable',async({page})=>{
  await page.setViewportSize({width:320,height:568});await openResult(page,'sevenwonders');
  await page.evaluate(()=>{
    const text=[...document.querySelectorAll<HTMLElement>('[data-game-final-result] h1,[data-game-final-result] h2,[data-game-final-result] p,[data-game-final-result] b,[data-game-final-result] strong,[data-game-final-result] small,[data-game-final-result] dt,[data-game-final-result] dd,[data-game-final-result] button')].filter(e=>!e.closest('[data-game-avatar]'));
    const sizes=text.map(e=>parseFloat(getComputedStyle(e).fontSize));text.forEach((e,i)=>{e.style.fontSize=sizes[i]*2+'px';});
  });
  // Enlarging text can trigger another font/layout pass before native scrolling.
  await page.evaluate(async()=>{
    document.querySelector('[data-game-scroll-region="final-result-body"]')!.getBoundingClientRect();
    await document.fonts.ready;
    await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
  });
  const owner=page.locator('[data-game-scroll-region="final-result-body"]');
  await expect(async()=>{
    await owner.focus();await expect(owner).toBeFocused();await page.keyboard.press('End');
    await expect(page.locator('[data-game-result-score-total]')).toBeInViewport({timeout:1000});
  }).toPass({timeout:15000,intervals:[100,250,500]});
  for(const button of await page.locator('[data-game-final-result-actions]').getByRole('button').all())await expect(button).toBeInViewport({ratio:1});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});
for(const game of ['acquire','azul','catan'] as const) {
 test(game+' retains its existing result presentation',async({page})=>{
  await page.setViewportSize({width:390,height:844});await openResult(page,game);
  const root=page.locator('[data-game-final-result]');await expect(root).not.toHaveAttribute('data-game-final-result-presentation','standard');
  await expect(root.locator('[data-game-final-result-actions]')).toBeVisible();
 });
}
