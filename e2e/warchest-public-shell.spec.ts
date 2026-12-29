import {devices,expect,test as base,type Page} from '@playwright/test';
import {mockPublicData} from './helpers/warchest-public';
base.describe.configure({mode:'parallel'});
const pages=[['大厅',''],['排行','/rankings'],['玩法','/guide'],['我的','/me']] as const;
async function inspect(page:Page,width:number,height:number) {
  const shell=page.locator('[data-game-shell=app]');await expect(shell).toBeVisible();
  const header=page.locator('[data-game-shell-header]');await expect(header).toHaveCSS('height',width<768?'57px':'72px');
  const brand=header.locator('[data-game-brand]');await expect(brand).toHaveCount(1);
  const title=header.locator('[data-game-brand-title]');await expect(title).toHaveText('战争之匣');
  const headerBox=(await header.boundingBox())!,titleBox=(await title.boundingBox())!;
  expect(titleBox.y).toBeGreaterThanOrEqual(headerBox.y);expect(titleBox.y+titleBox.height).toBeLessThanOrEqual(headerBox.y+headerBox.height+1);
  const nav=page.locator('[data-game-shell-mobile-navigation]');
  if(width<768){
    const mark=header.locator('[data-game-brand-mark]');await expect(mark).toBeVisible();const box=(await mark.boundingBox())!;
    expect(box.x+box.width).toBeLessThanOrEqual(titleBox.x);expect(box.y).toBeGreaterThanOrEqual(headerBox.y);expect(box.y+box.height).toBeLessThanOrEqual(headerBox.y+headerBox.height+1);
    await expect(nav).toBeInViewport({ratio:1});await expect(nav.getByRole('link')).toHaveText(['大厅','排行','玩法','我的']);
    const n=(await nav.boundingBox())!;expect(n.height).toBeGreaterThanOrEqual(66);expect(n.y+n.height).toBeLessThanOrEqual(height+1);
    for(const link of await nav.getByRole('link').all())expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }else{
    await expect(nav).toBeHidden();await expect(page.getByRole('navigation',{name:'战争之匣导航'}).getByRole('link')).toHaveText(['大厅','排行','玩法','我的']);
    const profile=header.locator('[data-game-shell-profile]');const label=profile.locator('.warchest-shell-profile-name');
    await expect(label).toHaveText('War Chest 回归');await expect(label).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
    const p=(await profile.boundingBox())!,name=(await label.boundingBox())!,avatar=(await profile.locator('.user-avatar').boundingBox())!;
    expect(name.width).toBeGreaterThan(avatar.width);expect(name.height).toBeLessThanOrEqual(24);
    expect(name.x).toBeGreaterThanOrEqual(avatar.x+avatar.width);expect(name.x+name.width).toBeLessThanOrEqual(p.x+p.width+1);
    expect(name.y).toBeGreaterThanOrEqual(headerBox.y);expect(name.y+name.height).toBeLessThanOrEqual(headerBox.y+headerBox.height+1);
  }
  const geometry=await page.evaluate(()=>({width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,bg:getComputedStyle(document.querySelector('[data-game-shell]')!).getPropertyValue('--game-bg').trim(),text:getComputedStyle(document.querySelector('[data-game-shell]')!).color}));
  expect(geometry.width).toBeLessThanOrEqual(width+1);expect(geometry.height).toBeLessThanOrEqual(height+1);expect(geometry.bg).toBe('#0b1820');expect(geometry.text).toBe('rgb(236, 232, 220)');
}
for(const browserName of ['chromium','webkit'] as const){
  const test=base.extend({page:async({playwright,baseURL},use)=>{
    const browser=await playwright[browserName].launch(browserName==='webkit'&&process.env.WEBKIT_EXECUTABLE_PATH?{executablePath:process.env.WEBKIT_EXECUTABLE_PATH}:{});
    const context=await browser.newContext({baseURL,serviceWorkers:'block',deviceScaleFactor:1,userAgent:browserName==='webkit'?devices['iPhone 13'].userAgent:undefined,hasTouch:true});
    try{await use(await context.newPage());}finally{await browser.close();}
  }});
  test.describe(`${browserName} War Chest public shell`,()=>{
    for(const [width,height]of[[320,568],[390,844],[767,760],[768,760],[1440,900],[2560,1440]]){
      test(`brand, navigation and matching palette ${width}×${height}`,async({page},info)=>{
        await page.setViewportSize({width,height});await mockPublicData(page);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
        await page.goto('/game/warchest');await expect(page.locator('[data-game-lobby-hero]')).toBeVisible();
        for(const [label,path]of pages){
          const navigation=width<768?page.getByRole('navigation',{name:'战争之匣手机导航'}):page.getByRole('navigation',{name:'战争之匣导航'});
          await navigation.getByRole('link',{name:label,exact:true}).click();await expect(page).toHaveURL(new RegExp('/game/warchest'+path+'$'));await page.evaluate(()=>document.fonts.ready);await inspect(page,width,height);
          await expect(navigation.getByRole('link',{name:label,exact:true})).toHaveAttribute('aria-current','page');
          if(label==='大厅'){
            await page.screenshot({path:info.outputPath('lobby.png')});
            if(width===390 || width===1440){
              const before={header:await page.locator('[data-game-shell-header]').boundingBox(),nav:await navigation.boundingBox()};
              await page.getByRole('button',{name:'创建房间',exact:true}).click();const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();
              await expect(dialog).toHaveCSS('background-color','rgb(19, 40, 49)');await dialog.getByRole('button',{name:'取消',exact:true}).click();
              await expect(dialog).toHaveCount(0);expect(await page.locator('[data-game-shell-header]').boundingBox()).toEqual(before.header);expect(await navigation.boundingBox()).toEqual(before.nav);
              await page.getByRole('button',{name:'分享游戏',exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible();
              await page.getByRole('dialog').getByRole('button',{name:'关闭面板',exact:true}).click();await inspect(page,width,height);
            }
          }
        }
        expect(errors).toEqual([]);await page.screenshot({path:info.outputPath('profile.png')});
        if(width===390 || width===1440){await page.goto('/game/warchest/army');await expect(page.locator('.library-card')).toHaveCount(16);await expect(page.locator('.library-card').first()).toHaveCSS('background-color','rgb(19, 40, 49)');await page.screenshot({path:info.outputPath('library.png')});}
      });
    }
  });
}
