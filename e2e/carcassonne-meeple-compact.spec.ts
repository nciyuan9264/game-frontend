import { expect, test } from '@playwright/test';
import { statePreviewPath } from '../src/features/dev-preview/config';

test.describe.configure({ mode:'parallel' });
for (const [width,height] of [[320,568],[360,800],[390,844],[390,430],[767,844],[768,844],[1024,768],[1440,900],[2560,1440],[844,390]]) {
  test(`Carcassonne ${width}x${height}: compact meeple choices and fixed actions`, async ({page},info) => {
    await page.setViewportSize({width,height});
    await page.goto(statePreviewPath('carcassonne','place_meeple'));
    const cards=page.locator('.cc-claim-options > button');
    await expect(cards).toHaveCount(3);await page.evaluate(()=>document.fonts.ready);
    const measurements=await page.locator('.cc-claim-options').evaluate(element=>({
      columns:getComputedStyle(element).gridTemplateColumns.split(/\s+/).length,
      cards:[...element.children].map(e=>{const r=e.getBoundingClientRect();return{height:r.height,width:r.width,font:getComputedStyle(e.querySelector('b')!).fontSize}}),
    }));
    expect(measurements.columns).toBe(width<768?3:1);
    expect(measurements.cards.every(c=>c.height>=44&&c.width>=44&&c.font==='13px')).toBe(true);
    const body=page.locator('.cc-action-content'),footer=page.locator('[data-carcassonne-action-footer]');
    await expect(footer).toBeInViewport({ratio:1});
    if(width<768){
      for(const card of await cards.all())await expect(card).toBeInViewport({ratio:1});
      expect(await body.evaluate(e=>e.scrollHeight-e.clientHeight)).toBeLessThanOrEqual(1);
    }
    await page.screenshot({path:info.outputPath(`meeple-choices-${width}-${height}.png`)});
    await page.getByRole('button',{name:/^选择农夫/}).first().click();
    await expect(page.getByRole('button',{name:'确认随从',exact:true})).toBeEnabled();
    if(width<768){
      await expect(page.getByRole('button',{name:/^选择农夫/}).first()).toContainText('终局3分/城');
      expect(await body.evaluate(e=>e.scrollHeight-e.clientHeight)).toBeLessThanOrEqual(1);
      for(const card of await cards.all())await expect(card).toBeInViewport({ratio:1});
    }
    await expect(page.getByRole('button',{name:'跳过随从',exact:true})).toBeInViewport({ratio:1});
    await expect(footer).toBeInViewport({ratio:1});
    await page.screenshot({path:info.outputPath(`meeple-selected-${width}-${height}.png`)});
  });
}
