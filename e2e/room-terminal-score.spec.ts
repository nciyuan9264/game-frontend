import { test, expect } from '@playwright/test';
import { gameCatalog } from '../src/features/home/model/gameCatalog';
import { installCompositionGame } from './helpers/game-composition';
test.describe.configure({mode:'parallel'});
for(const game of gameCatalog) {
 test(`${game.key}: takeover replaces a cached match with one terminal scene`,async({page},info)=>{
  await page.setViewportSize({width:390,height:844});const fixture=await installCompositionGame(page,game.key);fixture.startPlay();
  await page.goto(`/game/${game.key}/match?roomID=${fixture.roomID}`);await expect(page.locator('[data-game-match-viewport]')).toBeVisible();
  fixture.takeOver();await expect(page.locator('[data-game-session-terminal]')).toBeVisible();
  await expect(page.getByRole('heading',{name:'已在其他设备接管'})).toBeVisible();
  await expect(page.locator('[data-game-match-viewport],[data-game-room-page],[data-game-room-actions]')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'返回大厅',exact:true})).toBeInViewport();
  expect(await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight)).toBeLessThanOrEqual(1);
  await info.attach('terminal.png',{body:await page.screenshot({path:info.outputPath('terminal.png')}),contentType:'image/png'});
 });
}
for(const [width,height]of [[320,568],[390,844]])for(const {key:game} of gameCatalog){
 test(`${game} ${width}: preparation dock uses compact Acquire geometry`,async({page},info)=>{
  await page.setViewportSize({width,height});const fixture=await installCompositionGame(page,game);await page.goto(`/game/${game}/match?roomID=${fixture.roomID}`);
  const dock=page.locator('[data-game-room-actions]');await expect(dock).toBeVisible();const box=await dock.boundingBox(),copy=await dock.locator(':scope>div').boundingBox(),button=await dock.locator(':scope>button').boundingBox();
  const border=await dock.evaluate(n=>parseFloat(getComputedStyle(n).borderLeftWidth)||0);
  expect(box!.height).toBeLessThanOrEqual(height<=640?95:114);expect(copy!.x-box!.x-border).toBeCloseTo(16,0);expect(button!.height).toBeGreaterThanOrEqual(44);
  expect(button!.y-copy!.y-copy!.height).toBeLessThanOrEqual(11.1);await expect(dock).toBeInViewport();
  await info.attach('room.png',{body:await page.screenshot({path:info.outputPath('room.png')}),contentType:'image/png'});
  if(game==='acquire'){fixture.takeOver();await expect(page.locator('[data-game-session-terminal]')).toBeVisible();await expect(dock).toHaveCount(0);}
 });
}
for(const [width,height]of [[320,568],[393,795],[390,844],[430,932],[1440,900]]){
 test(`Yahtzee ${width}×${height}: score options use the remaining match height`,async({page},info)=>{
  await page.setViewportSize({width,height});const fixture=await installCompositionGame(page,'yahtzee');fixture.startPlay();await page.goto(`/game/yahtzee/match?roomID=${fixture.roomID}`);
  const options=page.locator('[data-game-score-options]');await expect(options).toBeVisible();await page.evaluate(()=>document.fonts.ready);
  const box=await options.boundingBox();expect(box!.height).toBeGreaterThanOrEqual(height<=640?125:height<820?260:300);
  const visible=()=>options.locator('.yz-score-mobile').getByRole('button');
  if(width<768){await expect(visible()).toHaveCount(6);const first=await visible().first().boundingBox();expect(first!.height).toBeGreaterThanOrEqual(44);if(height>=790)await expect(visible().last()).toBeInViewport({ratio:1});
   await page.getByRole('tab',{name:'组合区 7 项',exact:true}).click();await expect(visible()).toHaveCount(7);if(height>=790)await expect(visible().last()).toBeInViewport({ratio:1});
   expect(await visible().first().evaluate(n=>getComputedStyle(n).opacity)).toBe('1');}
  await expect(page.getByTestId('confirm-score')).toBeInViewport();await expect(page.getByTestId('roll-dice')).toBeInViewport();
  expect(await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight)).toBeLessThanOrEqual(1);await info.attach('score.png',{body:await page.screenshot({path:info.outputPath('score.png')}),contentType:'image/png'});
 });
}
for(const [width,height]of [[390,844],[1440,900]]){
 test(`homepage ${width}: Acquire hero image covers the complete card`,async({page},info)=>{
  await page.setViewportSize({width,height});await installCompositionGame(page,'acquire');await page.goto('/');const card=page.locator('[data-game-gallery] .hero-card');const image=card.locator('img.hero-image');await expect(image).toBeVisible();await image.evaluate((n:HTMLImageElement)=>n.decode());
  const a=await card.boundingBox(),b=await image.boundingBox();expect(b!.y).toBeCloseTo(a!.y,0);expect(b!.x).toBeCloseTo(a!.x,0);expect(b!.height).toBeGreaterThanOrEqual(a!.height-1);
  await info.attach('home.png',{body:await page.screenshot({path:info.outputPath('home.png')}),contentType:'image/png'});
 });
}
