import { test, expect } from '@playwright/test';
import { previewPath } from '../src/features/dev-preview/config';
const sizes=[[1440,900],[1024,768],[2560,1440],[390,844],[360,800],[320,568],[767,844],[768,844]];
for(const [width,height] of sizes)test(`7 Wonders Duel ${width}×${height}: public pages and stages`,async({page})=>{
 await page.setViewportSize({width,height});const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 for(const scene of ['lobby','room-ready','rankings','guide','profile','draft','play','progress','starter','result']){
  await page.goto(previewPath('sevenwonders',scene as Parameters<typeof previewPath>[1],false));
  await expect(page.locator('.sevenwonders-root').first()).toBeVisible();
  const selector=scene==='lobby'?'[data-game-mobile-lobby-hero],.sw-lobby-hero':scene==='room-ready'?'[data-game-room-page]':scene==='play'?'.sw-board':scene==='draft'?'.sw-draft':scene==='progress'?'[data-sw-forced-task=choose_progress]':scene==='starter'?'[data-sw-forced-task=choose_starter]':scene==='result'?'.sw-result-hero':scene==='profile'?'[data-game-public-mobile=profile],.sw-profile-page':scene==='rankings'?'[data-game-public-mobile=rankings],.sw-ranking-list':'[data-game-public-mobile=guide],.sw-guide';
  await expect(page.locator(selector).first()).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(scene==='play'){const ratios=await page.locator('.sw-player-strip .sw-avatar').evaluateAll(ns=>ns.map(n=>{const b=n.getBoundingClientRect();return Math.abs(b.width-b.height)}));expect(ratios.every(n=>n<.2)).toBe(true);await page.locator('.sw-board .sw-accessible').first().click();if(width<768){await expect(page.getByRole('dialog')).toBeVisible();await expect(page.getByRole('button',{name:/确认建造/})).toBeVisible();await page.getByRole('button',{name:'取消选择',exact:true}).click()}}
  if([390,320,1440].includes(width))await page.screenshot({path:`../.artifacts/sevenwonders/implemented-${scene}-${width}.png`});
 }
 expect(errors).toEqual([]);
});
test('7 Wonders Duel matches current Acquire mobile geometry',async({page})=>{await page.setViewportSize({width:390,height:844});const read=()=>page.locator('[data-game-mobile-lobby-hero]').evaluate(n=>({height:n.getBoundingClientRect().height,padding:getComputedStyle(n).padding,radius:getComputedStyle(n).borderRadius,font:getComputedStyle(n.querySelector('h1')!).fontSize}));await page.goto('/__dev/game?game=acquire&scene=lobby&controls=0');await expect(page.locator('[data-game-mobile-lobby-hero]')).toBeVisible();const acquire=await read();await page.goto('/__dev/game?game=sevenwonders&scene=lobby&controls=0');await expect(page.locator('[data-game-mobile-lobby-hero]')).toBeVisible();expect(await read()).toEqual(acquire)});
