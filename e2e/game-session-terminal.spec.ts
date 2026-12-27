import { test, expect } from '@playwright/test';
import { gameCatalog } from '../src/features/home/model/gameCatalog';
import { installCompositionGame } from './helpers/game-composition';
test.describe.configure({ mode: 'parallel' });

for (const [width, height] of [[320,568],[390,844],[1440,900],[2560,1440]]) for (const game of gameCatalog) {
 test(`${game.key}: terminal layout and return ${width}×${height}`, async ({ page }, info) => {
  await page.setViewportSize({ width, height });
  const fixture = await installCompositionGame(page, game.key); fixture.startPlay();
  await page.goto(`/game/${game.key}/match?roomID=${fixture.roomID}`);
  await expect(page.locator('[data-game-match-viewport]')).toBeVisible();
  fixture.takeOver();
  const terminal = page.locator('[data-game-session-terminal]'), card = terminal.locator('[data-game-session-terminal-content]');
  await expect(terminal).toBeVisible(); await expect(card).toBeVisible();
  await expect(page.getByRole('heading',{name:'已在其他设备接管',exact:true})).toHaveCount(1);
  await expect(page.locator('[data-game-match-viewport],[data-game-room-page],[data-game-room-actions]')).toHaveCount(0);
  await expect(terminal.getByRole('button',{name:'重新验证',exact:true})).toHaveCount(0);
  await page.evaluate(()=>document.fonts.ready);
  const bounds = await terminal.evaluate(n=>{const t=n.getBoundingClientRect(),element=n.querySelector('[data-game-session-terminal-content]')!,c=element.getBoundingClientRect(),h=n.querySelector('h1')!,p=n.querySelector('p')!;return {centerX:Math.abs(c.x+c.width/2-t.x-t.width/2),centerY:Math.abs(c.y+c.height/2-t.y-t.height/2),width:c.width,top:c.top-t.top,bottom:t.bottom-c.bottom,title:parseFloat(getComputedStyle(h).fontSize),description:parseFloat(getComputedStyle(p).fontSize),descriptionWeight:getComputedStyle(p).fontWeight,align:getComputedStyle(element).textAlign}});
  expect(bounds.centerX).toBeLessThanOrEqual(1); expect(bounds.centerY).toBeLessThanOrEqual(1);
  expect(bounds.width).toBeLessThanOrEqual(480);expect(bounds.top).toBeGreaterThanOrEqual(14);expect(bounds.bottom).toBeGreaterThanOrEqual(14);
  expect(bounds.title).toBe(width<768?24:28);expect(bounds.description).toBe(14);expect(bounds.descriptionWeight).toBe('400');expect(bounds.align).toBe('center');
  const colors=await terminal.evaluate(n=>{const probe=document.createElement('span');probe.style.color='var(--game-text,var(--game-ui-text))';probe.style.backgroundColor='var(--game-panel,var(--game-ui-panel))';n.append(probe);const card=n.querySelector('[data-game-session-terminal-content]')!,heading=n.querySelector('h1')!,sameText=getComputedStyle(probe).color===getComputedStyle(heading).color,samePanel=getComputedStyle(probe).backgroundColor===getComputedStyle(card).backgroundColor;probe.remove();return {sameText,samePanel}});expect(colors).toEqual({sameText:true,samePanel:true});
  const button=terminal.getByRole('button',{name:'返回大厅',exact:true});await expect(button).toBeInViewport();const b=await button.boundingBox();expect(b!.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight)).toBeLessThanOrEqual(1);expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  if(['sevenwonders','acquire','azul','quoridor','warchest','fugitive'].includes(game.key))await page.screenshot({path:info.outputPath(`${game.key}-${width}.png`),animations:'disabled'});
  await button.click();await expect(page).toHaveURL(new RegExp(`/game/${game.key}/?$`));
 });
}

for(const game of gameCatalog)test(`${game.key}: takeover replaces preparation`,async({page})=>{
 const fixture=await installCompositionGame(page,game.key);await page.goto(`/game/${game.key}/match?roomID=${fixture.roomID}`);await expect(page.locator('[data-game-room-actions]')).toBeVisible();fixture.takeOver();await expect(page.locator('[data-game-session-terminal-content]')).toBeVisible();await expect(page.locator('[data-game-room-actions],[data-game-room-page],[data-game-match-viewport]')).toHaveCount(0);
});

for(const game of gameCatalog)test(`${game.key}: invalid link uses the same terminal template`,async({page})=>{
 await page.setViewportSize({width:320,height:568});await installCompositionGame(page,game.key);await page.goto(`/game/${game.key}/match`);await expect(page.locator('[data-game-session-terminal-content]')).toBeVisible();await expect(page.getByRole('heading',{name:'对局链接无效',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'返回大厅',exact:true})).toBeInViewport();
});

for(const key of ['sevenwonders','acquire','azul','quoridor','fugitive','warchest'])test(`${key}: short terminal keeps its action reachable`,async({page})=>{
 await page.setViewportSize({width:320,height:360});const fixture=await installCompositionGame(page,key);fixture.startPlay();await page.goto(`/game/${key}/match?roomID=${fixture.roomID}`);await expect(page.locator('[data-game-match-viewport]')).toBeVisible();fixture.takeOver();const terminal=page.locator('[data-game-session-terminal]');await expect(terminal).toBeVisible();const button=terminal.getByRole('button',{name:'返回大厅',exact:true});await button.scrollIntoViewIfNeeded();await expect(button).toBeInViewport();expect(await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight)).toBeLessThanOrEqual(1);
});
