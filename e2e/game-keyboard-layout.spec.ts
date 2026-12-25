import { test, expect } from '@playwright/test';
import { gameCatalog } from '../src/features/home/model/gameCatalog';
import { installCompositionGame } from './helpers/game-composition';
test.describe.configure({mode:'parallel'});
const installKeyboard=async(page:import('@playwright/test').Page)=>page.addInitScript(()=>{
 let height=innerHeight;const viewport=new EventTarget();Object.defineProperties(viewport,{height:{get:()=>height},width:{get:()=>innerWidth},scale:{value:1},offsetTop:{value:0},offsetLeft:{value:0}});
 Object.defineProperty(window,'visualViewport',{configurable:true,value:viewport});
 Object.defineProperty(window,'setTestKeyboardHeight',{value:(value:number)=>{height=value;viewport.dispatchEvent(new Event('resize'));}});
});
for(const game of gameCatalog){
 test(`${game.key}: keyboard changes visible area without reflowing the page`,async({page})=>{
  await page.setViewportSize({width:390,height:844});await installKeyboard(page);await installCompositionGame(page,game.key,{empty:true});await page.goto(`/game/${game.key}`);
  const field=page.getByLabel('查找房间号',{exact:true});await expect(field).toBeVisible();await field.scrollIntoViewIfNeeded();await field.focus();
  const snapshot=()=>page.evaluate(()=>{const root=document.querySelector('[data-game-shell]')!,head=document.querySelector('[data-game-shell-header]')!,input=document.querySelector('[data-game-join-room-card] input')!,owner=input.closest('[data-game-mobile-scroll-owner]')!;return{height:root.getBoundingClientRect().height,header:head.getBoundingClientRect().y,logical:input.getBoundingClientRect().y-owner.getBoundingClientRect().y+owner.scrollTop};});
  const before=await snapshot();
  for(const height of [794,684,544]){await page.evaluate(value=>(window as unknown as {setTestKeyboardHeight:(h:number)=>void}).setTestKeyboardHeight(value),height);await expect.poll(snapshot).toEqual(before);}
  // Scrolling rounds to device pixels; retain at least 11px above the keyboard.
  await expect.poll(async()=>field.evaluate(n=>n.getBoundingClientRect().bottom)).toBeLessThanOrEqual(533);
  // Switching native controls must not momentarily collapse the shell.
  await page.evaluate(()=>{const select=document.createElement('select');select.setAttribute('aria-label','键盘切换原生选择');select.innerHTML='<option>选择</option>';select.style.cssText='position:fixed;top:200px;left:20px';document.querySelector('[data-game-shell]')!.append(select);select.focus();});
  expect((await snapshot()).height).toBe(before.height);await page.getByLabel('键盘切换原生选择').evaluate(n=>{(n as HTMLElement).blur();n.remove();});
  for(const height of [604,704,844]){await page.evaluate(value=>(window as unknown as {setTestKeyboardHeight:(h:number)=>void}).setTestKeyboardHeight(value),height);expect((await snapshot()).height).toBe(before.height);}
  await expect.poll(async()=>field.evaluate(n=>n.closest<HTMLElement>('[data-game-mobile-scroll-owner]')!.style.paddingBottom)).toBe('');
 });
}
test('homepage keyboard keeps the gallery layout stable',async({page})=>{
 await page.setViewportSize({width:390,height:844});await installKeyboard(page);await installCompositionGame(page,'acquire');await page.goto('/');const input=page.locator('[data-game-gallery] input').first();await input.focus();
 const before=await page.locator('[data-game-gallery]').boundingBox();await page.evaluate(()=>(window as unknown as {setTestKeyboardHeight:(h:number)=>void}).setTestKeyboardHeight(544));await expect.poll(()=>page.locator('[data-game-gallery]').boundingBox()).toEqual(before);
});
test('game select scrolls only its option list',async({page})=>{
 await page.setViewportSize({width:390,height:844});await installCompositionGame(page,'yahtzee');await page.goto('/game/yahtzee');await page.getByRole('button',{name:'创建房间',exact:true}).click();
 const trigger=page.getByRole('combobox',{name:'房间席位',exact:true});await trigger.click();const menu=page.locator('[data-game-select-menu]');await menu.evaluate(n=>{n.style.maxHeight='80px';n.scrollTop=0;});
 const scrolls=()=>page.evaluate(()=>[document.documentElement.scrollTop,...[...document.querySelectorAll('[data-game-shell],[data-game-dialog],[data-game-dialog-body]')].map(n=>n.scrollTop)]);
 const before=await scrolls();await trigger.press('Home');await trigger.press('End');await expect.poll(async()=>menu.evaluate(n=>n.scrollTop)).toBeGreaterThan(0);expect(await scrolls()).toEqual(before);
 await trigger.press('Enter');await expect(menu).toHaveCount(0);await expect(trigger).toBeFocused();expect(await scrolls()).toEqual(before);
});
test('keyboard keeps the dialog controls in the visible area and the background stable',async({page})=>{
 await page.setViewportSize({width:390,height:844});await installKeyboard(page);await installCompositionGame(page,'yahtzee');await page.goto('/game/yahtzee');
 const shell=page.locator('[data-game-shell]');const before=await shell.boundingBox();await page.getByLabel('查找房间号',{exact:true}).fill('TEST');await page.getByRole('button',{name:'查找房间',exact:true}).click();
 const dialog=page.getByRole('dialog'),input=dialog.getByRole('textbox').first();await input.focus();
 for(const height of [744,644,544]){
  await page.evaluate(value=>(window as unknown as {setTestKeyboardHeight:(h:number)=>void}).setTestKeyboardHeight(value),height);
  await expect.poll(()=>shell.boundingBox()).toEqual(before);
  await expect.poll(async()=>{const box=await dialog.boundingBox();return box!.y+box!.height;}).toBeLessThanOrEqual(height+1);
  await expect(input).toBeVisible();await expect(dialog.locator('[data-game-dialog-footer] button').last()).toBeVisible();
 }
});
