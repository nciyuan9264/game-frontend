import { test, expect } from '@playwright/test';
const viewports = [[1440,900],[1024,768],[2560,1440],[390,844],[360,800],[320,568],[767,844],[768,844]];
for (const [width,height] of viewports) {
 test(`Carcassonne ${width}×${height}: geometry and public pages`, async ({ page }) => {
  await page.setViewportSize({width,height});
  for (const scene of ['lobby','room-ready','rankings','guide','profile','play','meeple','round','result']) {
   await page.goto(`/__dev/game?game=carcassonne&scene=${scene}&controls=0`);
   await expect(page.locator('.carcassonne-root').first()).toBeVisible();
   await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
   if(scene==='lobby' && width<768) {
    const geometry=await page.evaluate(() => { const hero=document.querySelector('[data-game-mobile-lobby-hero]');const root=document.querySelector('[data-game-shell]')!;return {gutter:getComputedStyle(root).getPropertyValue('--game-mobile-page-gutter'),height:hero?.getBoundingClientRect().height,title:hero?.querySelector('h1')&&getComputedStyle(hero.querySelector('h1')!).fontSize};});
    expect(geometry.gutter.trim()).toBe('14px');expect(geometry.title).toBe('26px');expect(geometry.height).toBeGreaterThanOrEqual(220);expect(geometry.height).toBeLessThanOrEqual(235);
   }
   if (scene==='result') await expect(page.locator('[data-game-match-topbar]')).toHaveCount(0);
   if (scene==='play') { const circles = await page.locator('.cc-player-strip .cc-avatar').evaluateAll(nodes => nodes.map(n => { const r=n.getBoundingClientRect(); return Math.abs(r.width-r.height); })); expect(circles.every(delta=>delta<.1)).toBe(true); await expect(page.getByRole('button',{name:'确认地块',exact:true})).toBeDisabled();await page.getByRole('button',{name:width<768?'地图候选 A':'选择候选 A',exact:true}).click();await expect(page.getByRole('button',{name:'确认地块',exact:true})).toBeEnabled(); }
   if ([390,320,1440].includes(width)) await page.screenshot({path:`../.artifacts/carcassonne/implemented-${scene}-${width}.png`});
  }
 });
}
test('Carcassonne mobile lobby matches real Acquire geometry',async({page})=>{await page.setViewportSize({width:390,height:844});const read=()=>page.locator('[data-game-mobile-lobby-hero]').evaluate(n=>({height:n.getBoundingClientRect().height,padding:getComputedStyle(n).padding,radius:getComputedStyle(n).borderRadius,font:getComputedStyle(n.querySelector('h1')!).fontSize}));await page.goto('/__dev/game?game=acquire&scene=lobby&controls=0');const acquire=await read();await page.goto('/__dev/game?game=carcassonne&scene=lobby&controls=0');expect(await read()).toEqual(acquire);});
