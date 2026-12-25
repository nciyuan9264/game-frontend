import { test, expect } from '@playwright/test';
import { gameCatalog } from '../src/features/home/model/gameCatalog';
import { installCompositionGame } from './helpers/game-composition';
test.describe.configure({mode:'parallel'});
for (const game of gameCatalog) {
 test(`${game.key}: public content has coherent desktop boundaries`,async({page},info)=>{
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({width:1920,height:1080});await installCompositionGame(page,game.key,{empty:true});
  await page.goto(`/game/${game.key}`);await expect(page.locator('[data-game-public-page=lobby]')).toBeVisible();await page.evaluate(()=>document.fonts.ready);
  const join=page.locator('[data-game-join-room-card]');const h=await join.locator('h3').boundingBox(),f=await join.locator('form').boundingBox();
  expect(f!.y-h!.y-h!.height).toBeCloseTo(12,0);
  const empty=page.locator('[data-game-lobby-empty]');const browser=page.locator('[data-game-lobby-browser]');
  const b=await browser.boundingBox(),e=await empty.boundingBox(),icon=await empty.locator('svg').boundingBox();
  expect(e!.height).toBeGreaterThanOrEqual(280);expect(e!.width).toBeCloseTo(b!.width,0);expect(Math.abs(icon!.x+icon!.width/2-e!.x-e!.width/2)).toBeLessThan(1);
  if(game.key==='acquire'){await expect(page.getByText('七家公司',{exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:/查看 .* 股价/})).toHaveCount(7);}
  await page.goto(`/game/${game.key}/rankings`);await expect(page.locator('[data-game-public-page=rankings]')).toBeVisible();
  await expect(page.locator('[data-game-ranking-row]')).toHaveCount(8);
  const intro=await page.locator('[data-game-mobile-rank-hero]').boundingBox(),table=await page.locator('[data-game-mobile-rank-panel]').boundingBox();
  expect(intro!.x).toBeCloseTo(table!.x,0);expect(intro!.width).toBeCloseTo(table!.width,0);expect(intro!.width).toBeLessThanOrEqual(1100);
  await page.goto(`/game/${game.key}/guide`);await expect(page.locator('[data-game-public-page=guide]')).toBeVisible();await page.evaluate(()=>document.fonts.ready);
  const visual=await page.locator('[data-game-mobile-guide-media]').boundingBox(),facts=await page.locator('[data-game-guide-facts]').boundingBox();
  expect(facts!.y-visual!.y-visual!.height).toBeGreaterThanOrEqual(-1);expect(facts!.y-visual!.y-visual!.height).toBeLessThanOrEqual(2);
  const copy=await page.locator('[data-game-mobile-scroll-owner=guide]').boundingBox(),hint=await page.locator('[data-game-guide-hint]').boundingBox(),actions=await page.locator('[data-game-guide-actions]').boundingBox();
  expect(hint!.y-copy!.y-copy!.height).toBeLessThanOrEqual(24);expect(actions!.y-hint!.y-hint!.height).toBeLessThanOrEqual(20);
  await expect(page.locator('[data-game-guide-actions]')).toBeInViewport();
  await info.attach('guide.png',{body:await page.screenshot(),contentType:'image/png'});
  await page.goto(`/game/${game.key}/me`);await expect(page.locator('[data-game-public-page=profile]')).toBeVisible();
  await expect(page.getByText('PLAYER ID',{exact:false})).toHaveCount(0);await expect(page.locator('[data-game-profile-email]')).toContainText('player@example.com');
  expect(errors).toEqual([]);
 });
}
for(const [width,height]of [[1440,900],[1920,1080],[1880,1160],[2560,1440],[320,568],[390,844]]) {
 test(`Acquire ${width}×${height}: complete scene and all 108 parcels fit`,async({page},info)=>{
  await page.setViewportSize({width,height});const game=await installCompositionGame(page,'acquire');
  await page.goto(`/game/acquire/match?roomID=${game.roomID}`);await expect(page.locator('[data-game-room-page]')).toBeVisible();
  const frame=page.locator('[data-game-shell-content]');const box=await frame.boundingBox();
  if(width>=1800||height>1000){expect(Math.abs(box!.x+box!.width/2-width/2)).toBeLessThan(1);expect(Math.abs(box!.y+box!.height/2-height/2)).toBeLessThan(1);expect(await frame.evaluate(n=>getComputedStyle(n).borderTopWidth)).toBe('1px');}
  if(width>=768){const seat=await page.locator('[data-acquire-classic-stage] [data-game-room-seat-index]').first().boundingBox();expect(seat!.width).toBe(165);}
  await info.attach('room.png',{body:await page.screenshot(),contentType:'image/png'});
  game.startPlay();await page.goto(`/game/acquire/match?roomID=${game.roomID}`);await expect(page.locator('[data-game-match-viewport]')).toBeVisible();await page.evaluate(()=>document.fonts.ready);
  const top=await page.locator('[data-game-match-topbar]').boundingBox(),content=await page.locator('[data-game-play-content]').boundingBox();
  expect(top!.width).toBeCloseTo(content!.width,0);expect(top!.x).toBeCloseTo(content!.x,0);
  const grid=page.getByRole('group',{name:'12 列 9 行，共 108 块地'});await expect(grid.getByRole('button')).toHaveCount(108);
  await expect(grid.getByRole('button').first()).toBeInViewport({ratio:1});await expect(grid.getByRole('button').last()).toBeInViewport({ratio:1});
  const clipped=await grid.getByRole('button').last().evaluate(n=>{const r=n.getBoundingClientRect();for(let p=n.parentElement;p;p=p.parentElement){const s=getComputedStyle(p),b=p.getBoundingClientRect();if(/hidden|clip/.test(s.overflowY)&&r.bottom>b.bottom+1)return true;}return false;});expect(clipped).toBe(false);
  expect(await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight)).toBeLessThanOrEqual(1);
  await info.attach('play.png',{body:await page.screenshot(),contentType:'image/png'});
  if(width===320){await page.getByRole('button',{name:'查看完整公司行情',exact:true}).click();const dialog=page.getByRole('dialog',{name:'公司行情',exact:true});await expect(dialog).toBeVisible();await dialog.getByRole('button',{name:/查看 .* 股价/}).last().scrollIntoViewIfNeeded();await expect(dialog.getByRole('button',{name:/查看 .* 股价/}).last()).toBeInViewport();expect(await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight)).toBeLessThanOrEqual(1);}

 });
}
for(const [width,height]of [[320,568],[1440,900],[2560,1440]])for(const game of ['acquire','yahtzee','catan'])for(const route of ['', '/match?roomID=PREVIEW']){
 test(`${game} ${width}: loading fills its actual parent on ${route||'lobby'}`,async({page})=>{
  await page.setViewportSize({width,height});const fixture=await installCompositionGame(page,game,{loading:true});
  await page.goto(`/game/${game}${route}`);const content=page.locator('[data-game-loading-content]');await expect(content).toBeVisible();
  await expect.poll(async()=>page.evaluate(()=>{
    const node=document.querySelector('[data-game-loading-content]'),parent=document.querySelector('[data-game-shell-content]');
    if(!node)return false;const box=node.getBoundingClientRect(),area=parent?.getBoundingClientRect()??{x:0,y:0,width:innerWidth,height:innerHeight};
    return box.width>0&&box.height>0&&Math.abs(box.x+box.width/2-area.x-area.width/2)<2&&Math.abs(box.y+box.height/2-area.y-area.height/2)<2;
  })).toBe(true);
  await expect(page.locator('[data-game-loading] h2')).toBeVisible();await expect(page.locator('[data-game-loading] p')).toHaveCount(1);fixture.releaseLoading();
 });
}
for(const game of gameCatalog) {
 test(`${game.key}: bounded desktop frame keeps domain regions visible`,async({page},info)=>{
  await page.setViewportSize({width:2560,height:1440});const fixture=await installCompositionGame(page,game.key);fixture.startPlay();
  await page.goto(`/game/${game.key}/match?roomID=${fixture.roomID}`);await expect(page.locator('[data-game-match-viewport]')).toBeVisible();await page.evaluate(()=>document.fonts.ready);
  const frame=await page.locator('[data-game-shell-content]').boundingBox(),top=await page.locator('[data-game-match-topbar]').boundingBox();
  expect(frame!.width).toBeLessThanOrEqual(1700);expect(frame!.height).toBeLessThanOrEqual(1000);
  expect(Math.abs(frame!.x+frame!.width/2-1280)).toBeLessThan(1);expect(Math.abs(frame!.y+frame!.height/2-720)).toBeLessThan(1);
  expect(top!.x).toBeGreaterThanOrEqual(frame!.x);expect(top!.x+top!.width).toBeLessThanOrEqual(frame!.x+frame!.width+1);
  const clipped=await page.evaluate(()=>[...document.querySelectorAll<HTMLElement>('[data-game-layout-region="board"]')].filter(n=>n.checkVisibility()).filter(n=>/hidden|clip/.test(getComputedStyle(n).overflowY)&&n.scrollHeight>n.clientHeight+2).map(n=>({class:n.className,height:n.clientHeight,content:n.scrollHeight})));
  expect(clipped).toEqual([]);await info.attach('desktop.png',{body:await page.screenshot(),contentType:'image/png'});
 });
}
