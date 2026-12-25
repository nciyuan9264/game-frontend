import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { gameCatalog } from '../src/features/home/model/gameCatalog';
import { previewPath } from '../src/features/dev-preview/config';

const baseline = JSON.parse(readFileSync(new URL('./fixtures/acquire-ui-baseline.json',import.meta.url),'utf8'));
test.describe.configure({mode:'parallel'});
for(const [width,height]of [[390,844],[1440,900]]) {
 test(`Acquire room cards match the original theme at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height});await page.goto(previewPath('acquire','lobby',false));
  const card=page.locator('[data-game-room-card]').first();await expect(card).toBeVisible();
  const actual=await card.evaluate(node=>{const s=getComputedStyle(node),title=getComputedStyle(node.querySelector('h3')!),action=getComputedStyle(node.querySelector('button')!);return{bg:s.background,padding:s.padding,title:title.color,actionBg:action.background,actionColor:action.color};});
  const old=baseline.rows.find((row:{version:string;width:number;scene:string})=>row.version==='original'&&row.width===width&&row.scene==='lobby');
  expect(actual).toEqual({bg:old.card.bg,padding:old.card.padding,title:old.title.color,actionBg:old.action.bg,actionColor:old.action.color});
 });
}
test('Acquire retains its original PC orbit seats and scene artwork',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto(previewPath('acquire','room-ready',false));
 await expect(page.locator('[data-acquire-classic-stage]')).toBeVisible();
 const seats=await page.locator('[data-acquire-classic-stage] [data-game-room-seat-index]').evaluateAll(nodes=>nodes.map(node=>{const s=getComputedStyle(node);return{width:node.getBoundingClientRect().width,bg:s.background};}));
 const old=baseline.rows.find((row:{version:string;width:number;scene:string})=>row.version==='original'&&row.width===1440&&row.scene==='room-ready');
 expect(seats.slice(0,2)).toEqual(old.seats.slice(0,2).map((seat:{rect:{width:number};bg:string})=>({width:seat.rect.width,bg:seat.bg})));
 await expect(page.locator('[data-acquire-classic-stage] img')).toHaveAttribute('src',/table-art.webp/);
});
for(const game of gameCatalog){
 test(`${game.key}: uses the existing game theme`,async({page})=>{
  await page.setViewportSize({width:1440,height:900});await page.goto(previewPath(game.key,'lobby',false));
  await expect(page.locator('[data-game-public-page]')).toBeVisible();
  const colors=await page.locator('[data-game-shell]').evaluate(node=>{const s=getComputedStyle(node);return{body:s.color,palette:s.getPropertyValue('--game-ui-text'),accent:s.getPropertyValue('--game-ui-accent')};});
  expect(colors.palette.trim()).not.toBe('');expect(colors.accent.trim()).not.toBe('');
 });
}
