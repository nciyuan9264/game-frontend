import { expect, test } from '@playwright/test';
import { previewPath } from '../src/features/dev-preview/config';

test.describe.configure({ mode: 'parallel' });
test.use({ reducedMotion: 'reduce' });
const viewports = [[320,568],[360,800],[390,844],[767,844],[768,844],[1024,768],[1440,900],[2560,1440],[844,390],[390,430]];
for (const [width,height] of viewports) for (const state of ['initial','place_tile','place_meeple','turn_result']) {
  test(`Carcassonne board fit ${state} ${width}x${height}: board space and reachable actions`, async ({ page }) => {
    await page.setViewportSize({ width,height });
    const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
    const url = new URL(previewPath('carcassonne',state==='initial'?'ui-play':'ui-state',false),'http://fixture');
    if(state!=='initial')url.searchParams.set('state',state);
    await page.goto(url.pathname+url.search);
    const board=page.getByRole('region',{name:'拼城地图'}).or(page.locator('.cc-map')).first();
    await expect(board).toBeVisible();await page.evaluate(()=>document.fonts.ready);
    await expect.poll(()=>page.locator('.cc-map-viewport > svg').evaluate(e=>Math.max(Math.abs((e as SVGSVGElement).viewBox.baseVal.width-e.getBoundingClientRect().width),Math.abs((e as SVGSVGElement).viewBox.baseVal.height-e.getBoundingClientRect().height)))).toBeLessThanOrEqual(1);
    const geometry=await page.locator('.cc-play-grid').evaluate(element=>{
      const board=element.querySelector('.cc-map')!,actions=element.querySelector('.cc-action-panel')!,map=board.querySelector('.cc-map-viewport')!,svg=map.querySelector('svg')!;
      const rect=(e:Element)=>{const b=e.getBoundingClientRect();return{x:b.x,y:b.y,width:b.width,height:b.height,right:b.right,bottom:b.bottom}};
      return{columns:getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/).length,grid:rect(element),board:rect(board),actions:rect(actions),map:rect(map),transform:svg.querySelector(':scope>g')?.getAttribute('transform')};
    });
    if(width<768){expect(geometry.columns).toBe(1);expect(geometry.board.width).toBeGreaterThanOrEqual(width-30);expect(geometry.actions.y).toBeGreaterThanOrEqual(geometry.board.bottom-1);expect(geometry.board.height).toBeGreaterThanOrEqual(height<500?110:160);}
    else{expect(geometry.columns).toBe(2);expect(geometry.actions.x).toBeGreaterThanOrEqual(geometry.board.right-1);expect(geometry.board.width).toBeGreaterThan(300);}
    expect(geometry.map.width).toBeGreaterThan(250);expect(geometry.map.height).toBeGreaterThan(40);
    expect(Number(geometry.transform?.match(/scale\(([^)]+)\)/)?.[1])).toBeGreaterThan(0);
    const footer=page.locator('[data-carcassonne-action-footer]');
    await expect(footer).toBeVisible();await expect(footer).toBeInViewport({ratio:1});
    const before=await footer.boundingBox();expect(before!.y+before!.height).toBeLessThanOrEqual(height+1);
    for(const button of await footer.locator('button').all())expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    const scroll=page.getByRole('region',{name:'当前回合操作'});expect((await scroll.boundingBox())!.height).toBeGreaterThanOrEqual(44);await scroll.evaluate(e=>{e.scrollTop=e.scrollHeight});expect(await footer.boundingBox()).toEqual(before);
    if(state==='initial'){
      await scroll.evaluate(e=>{e.scrollTop=0});
      for(let rot=0;rot<4&&!await page.getByRole('button',{name:width<768?'地图候选 A':'选择候选 A',exact:true}).count();rot++)await page.getByRole('button',{name:'顺时针旋转地块',exact:true}).click();
      await page.getByRole('button',{name:width<768?'地图候选 A':'选择候选 A',exact:true}).click();
      await expect(footer.getByRole('button',{name:'确认地块',exact:true})).toBeEnabled();
      await expect(footer).toBeInViewport({ratio:1});
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight)).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);await page.screenshot({path:test.info().outputPath(`carcassonne-${state}-${width}-${height}.png`)});
  });
}

for (const [width,height] of [[320,568],[390,844],[1440,900]]) {
  test(`Carcassonne board interaction ${width}: zoom, drag and keyboard selection`, async ({ page }) => {
    await page.setViewportSize({width,height});
    await page.goto(previewPath('carcassonne','ui-play',false));
    const svg=page.getByRole('img',{name:'地图地块和可放置位置'});
    const transform=()=>svg.locator(':scope > g').getAttribute('transform');
    await page.evaluate(()=>document.fonts.ready);
    await expect.poll(()=>svg.evaluate(e=>Math.max(Math.abs((e as SVGSVGElement).viewBox.baseVal.width-e.getBoundingClientRect().width),Math.abs((e as SVGSVGElement).viewBox.baseVal.height-e.getBoundingClientRect().height)))).toBeLessThanOrEqual(1);
    await page.getByRole('button',{name:'适应地图',exact:true}).click();
    const before=await transform();
    await page.getByRole('button',{name:'放大地图',exact:true}).click();
    await expect.poll(transform).not.toBe(before);
    await page.getByRole('button',{name:'适应地图',exact:true}).click();
    await expect.poll(transform).toBe(before);
    const box=await svg.boundingBox();
    await page.mouse.move(box!.x+24,box!.y+24);await page.mouse.down();
    await page.mouse.move(box!.x+64,box!.y+44,{steps:5});await page.mouse.up();
    await expect.poll(transform).not.toBe(before);
    const confirm=page.getByRole('button',{name:'确认地块',exact:true});
    await expect(confirm).toBeDisabled();
    await page.getByRole('button',{name:'适应地图',exact:true}).click();
    const candidate=page.getByRole('button',{name:'地图候选 A',exact:true});
    for(let rot=0;rot<4&&!await candidate.count();rot++)await page.getByRole('button',{name:'顺时针旋转地块',exact:true}).click();
    await candidate.focus();await candidate.press('Enter');await expect(confirm).toBeEnabled();
    await expect(page.getByRole('button',{name:'顺时针旋转地块',exact:true})).toBeInViewport({ratio:1});
    await expect(confirm).toBeInViewport({ratio:1});
  });
}
