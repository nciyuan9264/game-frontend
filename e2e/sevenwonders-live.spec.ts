import {test,expect} from '@playwright/test';
for(const [width,height] of [[1440,900],[390,844],[320,568]])test(`7 Wonders Duel live engine ${width}: draft, human action and AI`,async({page})=>{
 await page.setViewportSize({width,height});await page.goto(`/game/sevenwonders/match?__preview=1&game=sevenwonders&scene=play&roomID=PREVIEW-SEVENWONDERS&controls=0&engine=${encodeURIComponent('ws://127.0.0.1:18295/ws')}`);
 await expect(page.locator('.sw-draft')).toBeVisible();
 for(let i=0;i<4;i++){const choice=page.locator('.sw-draft article button').filter({hasText:'选择'}).first();await expect(choice).toBeEnabled();await choice.click()}
 await expect(page.locator('.sw-board')).toBeVisible();
 for(let i=0;i<3;i++){
  await expect(page.locator('.sw-task')).toContainText('轮到你');
  await page.locator('.sw-available button').first().click();
  if(width<768)await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('tab',{name:'弃牌换币',exact:true}).click();await page.getByRole('button',{name:/确认弃牌/}).click();
  if(width<768)await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.locator('.sw-task')).toContainText('轮到你');
 }
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:`../.artifacts/sevenwonders/live-play-${width}.png`});
});
