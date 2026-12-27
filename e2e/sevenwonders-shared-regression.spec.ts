import { test, expect } from '@playwright/test';
for(const game of ['acquire','azul','quoridor'])for(const [width,height] of [[320,568],[390,844],[1440,900],[2560,1440]])test(`shared frame unchanged: ${game} ${width}`,async({page})=>{
 await page.setViewportSize({width,height});
 await page.goto(`/game/${game}/match?__preview=1&game=${game}&scene=ui-play&roomID=PREVIEW-${game.toUpperCase()}&controls=0`);
 await expect(page.locator('[data-game-match-viewport]')).toBeVisible();await page.evaluate(()=>document.fonts.ready);
 const size=await page.locator('[data-game-match-viewport]').evaluate(n=>{const r=n.getBoundingClientRect();return {w:r.width,h:r.height,b:r.bottom}});expect(size.w).toBeLessThanOrEqual(Math.min(width,1700)+1);expect(size.b).toBeLessThanOrEqual(height+1);await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight)).toBe(true);
});
