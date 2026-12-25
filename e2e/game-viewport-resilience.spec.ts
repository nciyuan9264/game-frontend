import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { previewPath, statePreviewPath } from '../src/features/dev-preview/config';
import { gameCatalog } from '../src/features/home/model/gameCatalog';
import type { GameKey } from '../src/features/home/model/gameCatalog';

const states: Record<string,{key:string}[]> = JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-states.json',import.meta.url),'utf8'));
test.describe.configure({mode:'parallel'});

for(const game of gameCatalog.map(value=>value.key)) {
 test(`${game}: long player names and room identity stay bounded`,async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.goto(statePreviewPath(game,states[game][0].key)+'&long=1');
  await expect(page.locator('[data-game-match-viewport],[data-game-final-result]').first()).toBeVisible();
  await page.locator('[data-game-match-topbar] strong').first().evaluate(node=>{
   node.textContent='ROOM-ABCDEFGHIJKLMNOPQRSTUVWXYZ-0123456789';
   node.setAttribute('title',node.textContent);
  });
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
  expect(await page.evaluate(()=>document.documentElement.scrollHeight)).toBeLessThanOrEqual(569);
  const ratios=await page.locator('[data-game-avatar]').evaluateAll(nodes=>nodes.map(node=>Math.abs(node.getBoundingClientRect().width-node.getBoundingClientRect().height)));
  expect(ratios.every(delta=>delta<.1)).toBe(true);
 });
 test(`${game}: keyboard viewport keeps room lookup and dialog actions reachable`,async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.addInitScript(()=>{
   const events=new EventTarget();
   Object.defineProperty(window,'visualViewport',{configurable:true,value:{width:320,height:568,scale:1,offsetTop:0,
    addEventListener:events.addEventListener.bind(events),removeEventListener:events.removeEventListener.bind(events),
    dispatchEvent:events.dispatchEvent.bind(events)}});
  });
  await page.goto(previewPath(game,'lobby',false));
  const lookup=page.getByRole('textbox',{name:'查找房间号'});await lookup.fill('PREVIEW-'+game.toUpperCase());
  await page.evaluate(()=>{Object.assign(window.visualViewport!,{height:330});window.visualViewport!.dispatchEvent(new Event('resize'));});
  await expect.poll(()=>page.locator('[data-game-shell]').evaluate(node=>node.getBoundingClientRect().height)).toBe(330);
  await lookup.press('Enter');
  if(game==='davinci') {await expect(page).toHaveURL(/\/match/);return;}
  await expect(page.getByRole('dialog')).toBeVisible();
  const action=page.getByRole('dialog').locator('button').last();
  const bounds=await action.boundingBox();expect(bounds!.y+bounds!.height).toBeLessThanOrEqual(331);
 });

 for(const [width,height]of [[320,568],[1024,768]]){
  test(`${game}: 200 percent text at ${width}×${height}`,async({page})=>{
   await page.setViewportSize({width,height});
   const state=states[game].find(value=>/discard|mergingSettle|place_meeple/.test(value.key))??states[game][0];
   await page.goto(statePreviewPath(game,state.key));
   await expect(page.locator('[data-game-match-viewport],[data-game-final-result]').first()).toBeVisible();
   await page.evaluate(()=>{
    const values=[...document.querySelectorAll<HTMLElement>('body *')].filter(node=>!node.closest('[aria-hidden=true]')&&node.tagName!=='SVG')
      .map(node=>({node,size:parseFloat(getComputedStyle(node).fontSize)}));
    values.forEach(({node,size})=>{if(size>0)node.style.setProperty('font-size',`${size*2}px`,'important');});
   });
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
   expect(await page.evaluate(()=>document.documentElement.scrollHeight)).toBeLessThanOrEqual(height+1);
   if(game==='acquire'&&width<768){const box=await page.locator('[data-game-match-actions]').boundingBox();expect(box!.y+box!.height).toBeLessThanOrEqual(height+1);}
   for(const dialog of await page.getByRole('dialog').all()){
    const box=await dialog.boundingBox();expect(box!.y).toBeGreaterThanOrEqual(-1);expect(box!.y+box!.height).toBeLessThanOrEqual(height+1);
   }
  });
 }
}
