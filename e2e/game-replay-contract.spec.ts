import { test, expect } from '@playwright/test';
import { gameCatalog } from '../src/features/home/model/gameCatalog';
import { previewPath } from '../src/features/dev-preview/config';

test.describe.configure({mode:'parallel'});
for(const game of gameCatalog.filter(value=>!['davinci','fugitive'].includes(value.key)))for(const [width,height]of [[320,568],[1440,900]]){
 test(`${game.key}: readonly replay frame and controls at ${width}×${height}`,async({page})=>{
  await page.setViewportSize({width,height});const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(previewPath(game.key,'ui-replay',false));
  const root=page.locator('[data-game-replay-viewport]');await expect(root).toBeVisible();
  await expect(page.getByRole('button',{name:'下一手',exact:true})).toBeEnabled();
  const controls=page.locator('[data-game-replay-controls]');const before=await controls.boundingBox();
  expect(before!.y+before!.height).toBeLessThanOrEqual(height+1);
  await page.getByRole('button',{name:'下一手',exact:true}).click();
  await expect(page.getByRole('button',{name:'上一手',exact:true})).toBeEnabled();
  const last=page.getByRole('button',{name:'最终局面',exact:true});
  if(await last.isEnabled())await last.click();
  await expect(page.getByRole('button',{name:'下一手',exact:true})).toBeDisabled();
  await page.locator('[data-game-scroll-region="replay-content"]').evaluate(node=>node.scrollTop=node.scrollHeight);
  expect(await controls.boundingBox()).toEqual(before);
  expect(await page.evaluate(()=>document.documentElement.scrollHeight)).toBeLessThanOrEqual(height+1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  await expect(root.locator('[data-game-replay-heading]')).toHaveCount(1);
  expect(errors).toEqual([]);
 });
}
