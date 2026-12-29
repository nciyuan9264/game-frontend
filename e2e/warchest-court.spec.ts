import { devices, expect, test as base, type Page } from '@playwright/test';
import type { WarChestRoomData } from '../src/api/generated/game-platform';
import {readFileSync} from 'node:fs';
const authority=JSON.parse(readFileSync(new URL('./fixtures/warchest-authority.json',import.meta.url),'utf8')) as typeof import('./fixtures/warchest-authority.json');
import { gameSnapshot, mockSession } from './helpers/warchest-court';

async function measure(page: Page) {
  return page.evaluate(()=>{
    const rect=(selector:string)=>{const r=document.querySelector(selector)!.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height};};
    const canvas=document.querySelector<HTMLCanvasElement>('[data-testid=warchest-particles]')!;
    const opaque=(canvas.getContext('2d')?.getImageData(Math.floor(canvas.width/2),Math.floor(canvas.height/2),1,1).data[3]??0)>200;
    return {opaque,board:rect('[data-testid=warchest-board]'),canvas:rect('[data-testid=warchest-particles]'),stage:rect('.board-stage'),dock:rect('[data-testid=warchest-command-dock]'),
      overflow:document.documentElement.scrollWidth>innerWidth || document.documentElement.scrollHeight>innerHeight};
  });
}
async function holdPresentation(page:Page) {
  const time=Date.now();await page.clock.install({time:new Date(time)});await page.clock.pauseAt(new Date(time+10_000));
}
async function expectStable(page: Page, before: Awaited<ReturnType<typeof measure>>) {
  const after=await measure(page);
  for(const key of ['board','stage','dock'] as const)for(const prop of ['x','y','width','height'] as const)
    expect(Math.abs(after[key][prop]-before[key][prop]),`${key}.${prop}`).toBeLessThanOrEqual(1);
  expect(after.overflow).toBe(false);expect(after.opaque).toBe(true);
}
base.describe.configure({mode:'parallel'});
for(const browserName of ['chromium','webkit'] as const){
  const test=base.extend({page:async({playwright,baseURL},use,info)=>{
    // Allow a native WebKit runner for this suite on hosts whose WPE process crashes during clock advancement.
    const width=Number(info.title.match(/(\d+)×\d+/)?.[1]||390);
    const webkitPath=(width>=1280&&process.env.WARCHEST_WEBKIT_DESKTOP_EXECUTABLE_PATH)||process.env.WARCHEST_WEBKIT_EXECUTABLE_PATH||process.env.WEBKIT_EXECUTABLE_PATH;
    // Native GTK uses software rendering on this host; its wall-clock budget is
    // independent of the simulated animation time and all layout assertions.
    if(browserName==='webkit'&&webkitPath?.includes('webkit-gtk')){
      const renderTimeout=Number(process.env.WARCHEST_NATIVE_WEBKIT_TEST_TIMEOUT_MS||info.timeout);
      if(!Number.isInteger(renderTimeout)||renderTimeout<info.timeout)throw new Error('WARCHEST_NATIVE_WEBKIT_TEST_TIMEOUT_MS must be an integer at least as large as the base test timeout.');
      info.setTimeout(renderTimeout);
    }
    const browser=await playwright[browserName].launch(browserName==='webkit'&&webkitPath?{executablePath:webkitPath}:{});
    const context=await browser.newContext({baseURL,serviceWorkers:'block',hasTouch:true,deviceScaleFactor:1,userAgent:browserName==='webkit'?devices['iPhone 13'].userAgent:devices['Pixel 5'].userAgent});
    try{await use(await context.newPage());}finally{await browser.close();}
  }});
  test.describe(`${browserName} Court gameplay`,()=>{
    for(const [width,height] of [[320,568],[360,800],[390,844],[700,760],[767,760],[768,760],[1024,768],[1440,900],[1920,1080],[2560,1440]]){
      test(`stable selection, pending and opposing move ${width}×${height}`,async({page},info)=>{
        await page.setViewportSize({width,height});const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
        const snapshot=gameSnapshot(),transport=await mockSession(page,snapshot);
        await page.goto('/game/warchest/match?roomID=warchest_layout');
        await expect(page.getByTestId('warchest-particles')).toBeVisible();
        await page.evaluate(()=>document.fonts.ready);
        await expect(page.locator('.court-battle')).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
        const original=await measure(page);
        for(const prop of ['x','y','width','height'] as const)expect(Math.abs(original.board[prop]-original.canvas[prop])).toBeLessThanOrEqual(1);
        expect(original.overflow).toBe(false);expect(original.opaque).toBe(true);
        const primary=page.locator('.commit-button');await expect(primary).toBeVisible();expect((await primary.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        await page.getByRole('button',{name:'行动：移动',exact:true}).click();await expectStable(page,original);
        await page.getByRole('button',{name:'取消行动选择',exact:true}).click();await expectStable(page,original);
        await page.getByRole('button',{name:'行动：移动',exact:true}).click();
        await page.getByRole('button',{name:'确认行动',exact:true}).click();
        await expect.poll(()=>transport.commands.some(message=>message.includes('"actionID":"action-move"'))).toBe(true);
        await expectStable(page,original);await expect(page.locator('[data-effect=move]')).toHaveCount(0);
        const moved=structuredClone(snapshot);moved.seq++;
        const room=moved.view.warchest.roomData;room.board.find(u=>u.unitID==='oak-sword')!.cell='0,1';
        room.currentPlayer='ai_2';room.currentSide='falcon';room.legalActions=[];
        room.activityLog.push({id:9,roundNo:4,playerID:'110',side:'oak',action:'move',unitType:'sword',to:'0,1',automatic:false,summary:'剑士移动至 D5',actorUnitID:'oak-sword',from:'-1,1',path:['0,1']} as typeof room.activityLog[number]);
        await holdPresentation(page);
        transport.send(moved);await expect(page.locator('.court-board')).toHaveAttribute('data-effect','move');await expectStable(page,original);
        await page.clock.runFor(800);await expect(page.locator('.court-board')).toHaveAttribute('data-effect','idle');await expectStable(page,original);
        await page.getByRole('button',{name:'查看对局规则',exact:true}).click();const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();
        const opponent=structuredClone(moved);opponent.seq++;const enemy=opponent.view.warchest.roomData;
        enemy.board.find(u=>u.unitID==='falcon-lancer')!.cell='2,-1';enemy.currentPlayer='110';enemy.currentSide='oak';
        enemy.activityLog.push({id:10,roundNo:4,playerID:'ai_2',side:'falcon',action:'move',unitType:'lancer',to:'2,-1',automatic:false,summary:'枪骑兵向前移动',actorUnitID:'falcon-lancer',from:'2,-2',path:['2,-1']} as typeof enemy.activityLog[number]);
        transport.send(opponent);await expect(dialog).toBeVisible();await expect(page.locator('.court-board')).toHaveAttribute('data-effect','move');
        await dialog.getByRole('button',{name:'关闭面板'}).click();await expectStable(page,original);
        await page.clock.runFor(800);await expect(page.locator('.court-board')).toHaveAttribute('data-effect','idle');expect(errors).toEqual([]);
        await page.screenshot({path:info.outputPath('court.png')});
      });
    }
    for(const kind of ['cavalry','pike','footman','archer']){
      test(`confirmed ${kind} attack has contact and particles`,async({page},info)=>{
        await page.setViewportSize({width:390,height:844});const snapshot=gameSnapshot();
        const source=snapshot.view.warchest.roomData;source.board.find(u=>u.unitID==='oak-sword')!.unitType=kind;
        const transport=await mockSession(page,snapshot);await page.goto('/game/warchest/match?roomID=warchest_layout');
        await expect(page.getByTestId('warchest-particles')).toBeVisible();const original=await measure(page);
        const next=structuredClone(snapshot);next.seq++;const room=next.view.warchest.roomData;
        room.board=room.board.filter(u=>u.unitID!=='falcon-cavalry');room.currentPlayer='ai_2';room.currentSide='falcon';room.legalActions=[];
        room.activityLog.push({id:9,roundNo:4,playerID:'110',side:'oak',action:'attack',unitType:kind,to:'-1,0',automatic:false,summary:'攻击移除一枚敌币',actorUnitID:'oak-sword',targetUnitID:'falcon-cavalry',from:'-1,1'} as typeof room.activityLog[number]);
        // Hold presentation time so the short windup remains observable under parallel browser load.
        await holdPresentation(page);
        transport.send(next);await expect(page.locator('.court-board')).toHaveAttribute('data-effect','attack');await expect(page.locator('.combat-banner')).toBeVisible();
        await expectStable(page,original);
        await page.clock.runFor(900);await expect(page.locator('.combat-verdict')).toBeVisible();await expect.poll(async()=>Number(await page.getByTestId('warchest-particles').getAttribute('data-particle-count'))).toBeGreaterThan(50);
        await page.screenshot({path:info.outputPath('impact.png')});await expectStable(page,original);
        await page.clock.runFor(2400);await expect(page.locator('.court-board')).toHaveAttribute('data-effect','idle');await expectStable(page,original);
        // Identical and missed snapshots show current state without replaying old damage.
        transport.send(next);await expect(page.locator('.court-board')).toHaveAttribute('data-effect','idle');
        const resync=structuredClone(next);resync.seq+=2;resync.view.warchest.roomData.activityLog.push({...room.activityLog.at(-1)!,id:10},{...room.activityLog.at(-1)!,id:11});
        transport.send(resync);await expect(page.locator('.court-board')).toHaveAttribute('data-effect','idle');
      });
    }
    for(const name of ['deploy','recruit','move','control','charge','round','victory','attack'] as const) {
      test(`real plugin ${name} sequence`,async({page},info)=>{
        await page.setViewportSize({width:390,height:844});const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
        const [before,next]=authority[name],transport=await mockSession(page,before);
        await page.goto('/game/warchest/match?roomID=warchest_layout');await expect(page.getByTestId('warchest-particles')).toBeVisible();
        const original=await measure(page);await holdPresentation(page);transport.send(next);
        const expected=name==='charge'?'move':name==='victory'?'control':name;
        if(name==='round'){await expect.poll(()=>page.locator('.court-board').getAttribute('data-effect')).not.toBe('idle');if(await page.locator('.court-board').getAttribute('data-effect')!=='round')await page.clock.runFor(2100);}
        await expect(page.locator('.court-board')).toHaveAttribute('data-effect',expected);await expectStable(page,original);
        if(name==='charge'){await page.clock.runFor(800);await expect(page.locator('.court-board')).toHaveAttribute('data-effect','attack');}
        if(name==='victory'){await page.clock.runFor(2100);await expect(page.locator('.court-board')).toHaveAttribute('data-effect','victory');await expectStable(page,original);}
        await page.screenshot({path:info.outputPath('real-'+name+'.png')});
        await page.clock.runFor(5500);
        if(name==='victory')await expect(page.getByTestId('warchest-results')).toBeVisible();
        else {await expect(page.locator('.court-board')).toHaveAttribute('data-effect','idle');await expectStable(page,original);}
        expect(errors).toEqual([]);
      });
    }
    test('guard and priest decisions keep the board and primary action reachable',async({page})=>{
      await page.setViewportSize({width:320,height:568});const snapshot=gameSnapshot(),transport=await mockSession(page,snapshot);
      await page.goto('/game/warchest/match?roomID=warchest_layout');await expect(page.getByTestId('warchest-particles')).toBeVisible();const original=await measure(page);
      const guard=structuredClone(snapshot);guard.seq++;const room=guard.view.warchest.roomData as unknown as WarChestRoomData;
      room.gameStatus='pending';room.pending={kind:'guard',side:'oak',playerID:'110',unitType:'guard',description:'选择防护损失来源'};
      room.legalActions=[{actionID:'guard-supply',action:'defend',defense:'supply'},{actionID:'guard-field',action:'defend',defense:'unit'}];
      transport.send(guard);await expect(page.getByRole('button',{name:/以补给抵挡/})).toBeVisible();await expectStable(page,original);
      await page.getByRole('button',{name:/以补给抵挡/}).click();await expect.poll(()=>transport.commands.some(m=>m.includes('guard-supply'))).toBe(true);
      const priest=structuredClone(snapshot);priest.seq+=2;const next=priest.view.warchest.roomData as unknown as WarChestRoomData;
      next.gameStatus='pending';next.pending={kind:'priest',side:'oak',playerID:'110',unitType:'sword',description:'立即使用追加指令'};
      next.legalActions=[{actionID:'priest-pass',action:'pass'}];transport.send(priest);
      await expect(page.getByText('立即使用追加指令', {exact:true}).first()).toBeVisible();await expectStable(page,original);
      await page.getByRole('button',{name:'更多行动'}).click();await page.getByRole('dialog').getByRole('button',{name:/跳过/}).click();
      await expect(page.getByRole('button',{name:'确认行动'})).toBeVisible();await expectStable(page,original);
    });
    test('faction colors follow the real side after a seat exchange',async({page})=>{
      await page.setViewportSize({width:390,height:844});const snapshot=gameSnapshot();
      snapshot.view.warchest.playerData['110'].side='falcon';snapshot.view.warchest.playerData.ai_2.side='oak';
      await mockSession(page,snapshot);await page.goto('/game/warchest/match?roomID=warchest_layout');
      await expect(page.locator('.court-player.self')).toHaveAttribute('data-side','1');
      await expect(page.locator('.court-player.self .court-player-score')).toHaveCSS('color','rgb(195, 147, 121)');
      await expect(page.locator('.court-player.opponent .court-player-score')).toHaveCSS('color','rgb(197, 210, 173)');
    });
    test('undeployed unit information is reachable and survives opposing updates',async({page})=>{
      await page.setViewportSize({width:320,height:568});const snapshot=gameSnapshot(),transport=await mockSession(page,snapshot);
      await page.goto('/game/warchest/match?roomID=warchest_layout');await expect(page.getByTestId('warchest-particles')).toBeVisible();
      const original=await measure(page);await expect(page.locator('.court-player.opponent .court-player-name>span')).toHaveText('渡鸦');await page.getByTestId('hand-1').click();
      await page.getByRole('button',{name:'打开对局菜单',exact:true}).click();await expect(page.getByText('先手标记',{exact:true})).toBeVisible();await page.getByRole('button',{name:'查看选中兵种情报',exact:true}).click();
      const dialog=page.getByRole('dialog',{name:'长枪兵',exact:true});await expect(dialog).toBeVisible();
      const next=structuredClone(snapshot);next.seq++;next.view.warchest.roomData.activityLog.push({...next.view.warchest.roomData.activityLog[0],id:9});
      transport.send(next);await expect(dialog).toBeVisible();await expectStable(page,original);
    });
    test('native SVG remains playable when canvas is unavailable',async({page})=>{
      await page.setViewportSize({width:390,height:844});await page.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null;});
      const transport=await mockSession(page);await page.goto('/game/warchest/match?roomID=warchest_layout');
      await expect(page.getByTestId('warchest-board')).toBeVisible();await expect(page.locator('.court-hit-board')).toHaveCount(0);
      await expect(page.getByTestId('warchest-particles')).toBeHidden();
      await page.getByRole('button',{name:'行动：移动',exact:true}).click();await page.getByRole('button',{name:'确认行动',exact:true}).click();
      await expect.poll(()=>transport.commands.some(message=>message.includes('action-move'))).toBe(true);
    });
    test('system reduced motion and background return skip stale effects',async({page})=>{
      await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:390,height:844});
      const snapshot=gameSnapshot(),transport=await mockSession(page,snapshot);await page.goto('/game/warchest/match?roomID=warchest_layout');await expect(page.getByTestId('warchest-particles')).toBeVisible();
      await expect(page.getByTestId('warchest-particles')).toHaveAttribute('data-particle-count','0');
      const next=structuredClone(snapshot);next.seq++;next.view.warchest.roomData.board.find(u=>u.unitID==='oak-sword')!.cell='0,1';
      next.view.warchest.roomData.activityLog.push({...next.view.warchest.roomData.activityLog[0],id:9,action:'move',to:'0,1'});
      transport.send(next);await expect(page.locator('.court-board')).toHaveAttribute('data-effect','idle');
    });
  });
}
