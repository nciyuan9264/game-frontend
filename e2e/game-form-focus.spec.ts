import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { gameCatalog } from '../src/features/home/model/gameCatalog';
import { installCompositionGame, type CompositionSnapshot } from './helpers/game-composition';
const states = JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-states.json', import.meta.url),'utf8')) as Record<string, {key:string;view:CompositionSnapshot}[]>;
test.describe.configure({mode:'parallel'});
for(const game of gameCatalog) {
 test(`${game.key}: mobile inputs have stable full-field focus and native 16px text`,async({page},info)=>{
  await page.setViewportSize({width:390,height:844});await installCompositionGame(page,game.key,{empty:true});
  await page.goto(`/game/${game.key}`);await expect(page.locator('[data-game-join-room-card]')).toBeVisible();await page.evaluate(()=>document.fonts.ready);
  const input=page.getByLabel('查找房间号',{exact:true}),form=page.locator('[data-game-join-room-card] form');
  await input.scrollIntoViewIfNeeded();
  const before=await form.boundingBox();await input.click();await input.fill('FRIENDS-ROOM');
  expect(await input.evaluate(n=>getComputedStyle(n).outlineStyle)).toBe('none');
  expect(await input.evaluate(n=>getComputedStyle(n).boxShadow)).toBe('none');
  expect(await input.evaluate(n=>parseFloat(getComputedStyle(n).fontSize))).toBeGreaterThanOrEqual(16);
  const after=await form.boundingBox();expect(after).toEqual(before);
  expect(await form.evaluate(n=>getComputedStyle(n).boxShadow)).not.toBe('none');
  for(const field of [input,page.getByLabel('搜索房间号或房主')])expect(await field.evaluate(n=>parseFloat(getComputedStyle(n).fontSize))).toBeGreaterThanOrEqual(16);
  // Exercise the shared native-control rule inside the same real game shell.
  await page.evaluate(()=>{const select=document.createElement('select');select.setAttribute('aria-label','原生选择验证');select.innerHTML='<option>选项</option>';select.style.cssText='position:fixed;top:120px;left:20px;z-index:100';document.querySelector('[data-game-shell]')!.append(select);});
  const select=page.getByLabel('原生选择验证');expect(await select.evaluate(n=>parseFloat(getComputedStyle(n).fontSize))).toBeGreaterThanOrEqual(16);await select.focus();
  expect(await page.evaluate(()=>visualViewport?.scale??1)).toBe(1);
  await select.evaluate(n=>n.remove());await input.focus();await info.attach('focused-input.png',{body:await page.screenshot(),contentType:'image/png'});
 });
}
for(const [game,phase]of [['acquire','buyStock'],['azul','drafting'],['tickettoride','turn']])for(const [width,height]of [[390,844],[1440,900]]) {
 test(`${game} ${width}: countdown width and clock stay fixed through digit changes`,async({page})=>{
  const sample=states[game].find(s=>s.key===phase)!;const view=Object.values(sample.view.view)[0];
  const deadline=(view.roomData as {turnDeadline:string}).turnDeadline,start=Date.parse(deadline)-120000;
  await page.clock.install({time:new Date(start)});await page.clock.pauseAt(new Date(start));await page.setViewportSize({width,height});
  const fixture=await installCompositionGame(page,game,{playSnapshot:sample.view});fixture.startPlay();await page.goto(`/game/${game}/match?roomID=${fixture.roomID}`);
  const timer=page.locator('[data-game-mobile-topbar-status] [role=timer]').last();await expect(timer).toBeVisible();
  let previous=120,first: {width:number;x:number;clock:number|null}|undefined;
  for(const seconds of [120,17,16,10,9,1,0]) {
    await page.clock.fastForward((previous-seconds)*1000);previous=seconds;
    await expect(timer).toHaveText(seconds?`${seconds}s`:game==='tickettoride'?'0s':'等待推进');
    const box=await timer.evaluate(n=>{const r=n.getBoundingClientRect(),icon=n.querySelector('svg');return{width:r.width,x:r.x,clock:icon?icon.getBoundingClientRect().x:null};});
    first??=box;expect(box.width).toBe(80);expect(box.x).toBe(first.x);expect(box.clock).toBe(first.clock);
    expect(await timer.evaluate(n=>getComputedStyle(n).animationName)).toBe('none');
  }
 });
}
test('desktop inputs retain their existing density and viewport allows manual zoom',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await installCompositionGame(page,'acquire',{empty:true});await page.goto('/game/acquire');
 const input=page.getByLabel('查找房间号',{exact:true});await expect(input).toBeVisible();expect(await input.evaluate(n=>getComputedStyle(n).fontSize)).toBe('16px');
 const viewport=await page.locator('meta[name=viewport]').getAttribute('content');expect(viewport).not.toMatch(/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?:\D|$)/i);
});

test.describe('touch tablet',()=>{
 test.use({hasTouch:true,isMobile:true});
 test('native fields stay at 16px above the mobile breakpoint',async({page})=>{
  await page.setViewportSize({width:1024,height:768});await installCompositionGame(page,'acquire',{empty:true});await page.goto('/game/acquire');await expect(page.locator('[data-game-join-room-card]')).toBeVisible();
  await page.evaluate(()=>{const input=document.createElement('input');input.setAttribute('aria-label','触控字体策略');input.style.cssText='font-size:12px;position:fixed;top:100px;left:20px';document.querySelector('[data-game-shell]')!.append(input);});
  const input=page.getByLabel('触控字体策略');await input.focus();expect(await input.evaluate(n=>getComputedStyle(n).fontSize)).toBe('16px');expect(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches)).toBe(true);
 });
});
test('homepage search uses the same mobile native-input policy',async({page})=>{
 await page.setViewportSize({width:390,height:844});await installCompositionGame(page,'acquire');await page.goto('/');
 const search=page.locator('[data-game-gallery] input').first();await expect(search).toBeVisible();await search.fill('Acquire');expect(await search.evaluate(n=>parseFloat(getComputedStyle(n).fontSize))).toBeGreaterThanOrEqual(16);
});
