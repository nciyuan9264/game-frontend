import { expect,test,type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { AcquireRoomView } from '../src/api/generated/game-platform';

type State={key:string;view:{seq:number;roomID:string;matchID:string;view:{acquire:AcquireRoomView}};replay:{playersData:Record<string,AcquireRoomView['playerData']>}};
const states:Record<string,State[]>=JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-states.json',import.meta.url),'utf8'));
function frame(key:string,seq:number){
  const state=states.acquire.find(s=>s.key===key)!,message=structuredClone(state.view);
  message.seq=seq;if(message.view.acquire.playerId!=='preview-player'){message.view.acquire.playerId='preview-player';message.view.acquire.playerData=structuredClone(state.replay.playersData['preview-player']);}
  return message;
}
async function prepare(page:Page,initial:ReturnType<typeof frame>,controlledClock=false){
  if(controlledClock){const time=Date.now();await page.clock.install({time});await page.clock.pauseAt(time+60_000);}
  const nativeFrameCancellation=()=>{
    const cancel=window.cancelAnimationFrame.bind(window);
    // Browsers permit cleanup to cancel both kinds of numeric handle. The mock
    // throws before clearTimeout can run; retain the native no-op in this case.
    window.cancelAnimationFrame=id=>{try{cancel(id);}catch(error){if(!(error instanceof Error)||error.message!=='Cannot clear timer: timer created with setTimeout() but cleared with cancelAnimationFrame()')throw error;}};
  };
  if(controlledClock)await page.addInitScript(nativeFrameCancellation);
  await page.addInitScript(({initial})=>{
    let socket:FixtureSocket,pending:string|undefined;
    let submissions=0;
    class FixtureSocket{
      static CONNECTING=0;static OPEN=1;static CLOSED=3;readyState=0;
      onopen:((e:Event)=>void)|null=null;onmessage:((e:MessageEvent)=>void)|null=null;onclose:((e:CloseEvent)=>void)|null=null;
      constructor(){socket=this;setTimeout(()=>{this.readyState=1;this.onopen?.(new Event('open'));this.onmessage?.(new MessageEvent('message',{data:JSON.stringify(initial)}))})}
      send(value:string){pending=JSON.parse(value).commandID;submissions++;(window as unknown as {acquireCommandCount:number}).acquireCommandCount=submissions}
      close(){this.readyState=3;this.onclose?.(new CloseEvent('close',{code:1000,wasClean:true}))}
    }
    window.WebSocket=FixtureSocket as unknown as typeof WebSocket;
    (window as unknown as {publishAcquireFrame:(value:unknown)=>void}).publishAcquireFrame=value=>{
      const next=value as typeof initial;
      socket.onmessage?.(new MessageEvent('message',{data:JSON.stringify(value)}));
      if(pending){socket.onmessage?.(new MessageEvent('message',{data:JSON.stringify({schemaVersion:2,type:'COMMAND_RESULT',roomID:next.roomID,matchID:next.matchID,seq:next.seq,commandID:pending,accepted:true})}));pending=undefined}
    };
    (window as unknown as {rejectAcquireCommand:()=>void}).rejectAcquireCommand=()=>{
      if(pending){socket.onmessage?.(new MessageEvent('message',{data:JSON.stringify({schemaVersion:2,type:'COMMAND_RESULT',roomID:initial.roomID,matchID:initial.matchID,seq:initial.seq,commandID:pending,accepted:false,errorCode:'INVALID_ACTION',message:'这个位置暂不可落地'})}));pending=undefined}
    };
  },{initial});
  const view=initial.view.acquire;
  await page.route('**/platform/**',route=>{
    const path=new URL(route.request().url()).pathname;
    let data:unknown={completed:true,options:[]};
    if(path.endsWith('/auth/profile'))data={user_id:view.playerId,display_name:'预览玩家',email:'preview@gamebus.online',roles:['player'],avatar:''};
    if(path.includes('/rooms/'))data={roomID:initial.roomID,gameType:'acquire',status:'playing',visibility:'private',ownerUserID:view.ownerID,ownerPlayerID:view.ownerID,maxPlayers:6,playerCount:Object.keys(view.roomData.players).length,currentMatchID:initial.matchID,currentMatchStatus:'running',nextRoundNo:2,metrics:{acquire:{emptyTileCount:108}},createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),players:Object.values(view.roomData.players)};
    return route.fulfill({contentType:'application/json',body:JSON.stringify({status_code:0,message:'ok',data})});
  });
  await page.goto('/game/acquire/match?roomID='+initial.roomID);
  if(controlledClock)await page.evaluate(nativeFrameCancellation);
  if(controlledClock)await expect.poll(async()=>{await page.clock.runFor(50);return page.locator('[data-acquire-board]').isVisible();}).toBe(true);
  else await expect(page.locator('[data-acquire-board]')).toBeVisible();
  await page.evaluate(()=>document.fonts.ready);if(controlledClock)await page.clock.runFor(100);
}
const publish=(page:Page,value:unknown)=>page.evaluate(value=>(window as unknown as {publishAcquireFrame:(value:unknown)=>void}).publishAcquireFrame(value),value);
const rects=(page:Page)=>page.evaluate(()=>{
  const rect=(e:Element|null)=>{if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}};
  return{board:rect(document.querySelector('[data-acquire-board]')),city:rect(document.querySelector('[data-game-layout-region="board"]')||document.querySelector('[data-acquire-board]')?.closest('section')||null),action:rect(document.querySelector('[data-game-match-actions]')||document.querySelector('[data-acquire-primary-action]')?.parentElement||null),viewport:rect(document.querySelector('[data-game-match-viewport]'))};
});
type MotionRect={x:number;y:number;width:number;height:number};
type MotionSample={pixels:number;particles:number;overlay:MotionRect;viewport:MotionRect};
async function publishEffect(page:Page,value:ReturnType<typeof frame>,kind:string){
  // Arm sampling and publish in one browser task, then retain the actual frame.
  // Separate protocol reads can outlive a short effect on a busy test host.
  await page.evaluate(({value,kind})=>{
    const target=window as unknown as {acquireMotionSample?:MotionSample;publishAcquireFrame:(value:unknown)=>void};
    target.acquireMotionSample=undefined;
    const started=performance.now();
    const rect=(element:Element):MotionRect=>{const r=element.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height};};
    const sample=()=>{
      const element=document.querySelector<HTMLCanvasElement>('[data-acquire-effects]');
      const viewport=document.querySelector('[data-game-match-viewport]');
      const particles=Number(element?.getAttribute('data-acquire-particle-count')||0);
      if(element&&viewport&&element.width&&element.height&&element.getAttribute('data-acquire-motion')===kind&&particles>0){
        const pixels=element.getContext('2d')!.getImageData(0,0,element.width,element.height).data;
        let visible=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i])visible++;
        if(visible>50){target.acquireMotionSample={pixels:visible,particles,overlay:rect(element),viewport:rect(viewport)};return;}
      }
      if(performance.now()-started<5000)requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
    target.publishAcquireFrame(value);
  },{value,kind});
  await expect.poll(async()=>{await page.clock.runFor(100);return page.evaluate(()=>(window as unknown as {acquireMotionSample?:MotionSample}).acquireMotionSample?.pixels||0);}).toBeGreaterThan(50);
  return page.evaluate(()=>(window as unknown as {acquireMotionSample:MotionSample}).acquireMotionSample);
}
test.describe.configure({mode:'parallel'});
test.use({video:'on'});
for(const [width,height] of [[320,568],[390,844],[767,844],[768,844],[1440,900],[2560,1440]]){
  test(`Acquire Canvas motion keeps live layout ${width}x${height}`,async({page},info)=>{
    const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
    await page.setViewportSize({width,height});await prepare(page,frame('createCompany',2),true);
    const canvas=page.locator('[data-acquire-effects]');await expect(canvas).toHaveAttribute('data-acquire-motion','idle');
    const original=await rects(page),samples:unknown[]=[];
    const stable=async(label:string)=>{const current=await rects(page);samples.push({label,...current});
      for(const key of ['board','city','action','viewport'] as const)if(original[key]&&current[key])for(const p of ['x','y','width','height'] as const)expect(Math.abs(current[key]![p]-original[key]![p]),label+' '+key+'.'+p).toBeLessThanOrEqual(1);
    };
    await page.getByRole('button',{name:'创建 Continental',exact:true}).click();await stable('company selection');
    await page.getByRole('button',{name:'确认创建公司',exact:true}).click();await stable('pending confirmation');
    await expect(canvas).toHaveAttribute('data-acquire-motion','idle');
    const foundSample=await publishEffect(page,frame('buyStock',3),'found');
    expect(foundSample.particles).toBeGreaterThan(0);
    await stable('founder impact');
    for(const key of ['x','y','width','height'] as const)expect(Math.abs(foundSample.overlay[key]-foundSample.viewport[key])).toBeLessThanOrEqual(1);
    await page.screenshot({path:info.outputPath(`acquire-found-${width}.png`)});
    await page.clock.runFor(2000);
    await expect(page.getByRole('button',{name:'确认购买',exact:true})).toBeVisible();
    await page.getByRole('button',{name:'关闭面板',exact:true}).click();
    await expect(canvas).toHaveAttribute('data-acquire-motion','idle');const frames=await canvas.getAttribute('data-acquire-frames');await page.clock.runFor(120);expect(await canvas.getAttribute('data-acquire-frames')).toBe(frames);
    await publish(page,frame('mergingSelection',4));await expect(canvas).toHaveAttribute('data-acquire-motion','merge');await page.clock.runFor(500);await stable('merger flow');
    await page.screenshot({path:info.outputPath(`acquire-merge-${width}.png`)});
    const payoutSample=await publishEffect(page,frame('mergingSettle',5),'payout');await stable('dividend frame');
    expect(payoutSample.particles).toBeGreaterThan(0);
    await page.screenshot({path:info.outputPath(`acquire-dividend-${width}.png`)});
    await publish(page,frame('end',6));await expect(canvas).toHaveAttribute('data-acquire-motion','finish');
    await page.clock.runFor(200);
    await page.screenshot({path:info.outputPath(`acquire-finish-${width}.png`)});
    await page.clock.runFor(2000);
    await expect(page.locator('[data-game-final-result]')).toBeVisible();
    await expect(canvas).toHaveCount(0);expect(errors).toEqual([]);
    await info.attach('same-page-geometry.json',{body:JSON.stringify({original,samples,foundSample,payoutSample}),contentType:'application/json'});
  });
}
test('Acquire reduced motion reveals the existing business dialog immediately',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:390,height:844});await prepare(page,frame('createCompany',2));
  await publish(page,frame('buyStock',3));await expect(page.getByRole('button',{name:'确认购买',exact:true})).toBeVisible();
  await expect(page.locator('[data-acquire-effects]')).toHaveAttribute('data-acquire-motion','idle');
  await publish(page,frame('end',4));await expect(page.locator('[data-game-final-result]')).toBeVisible();
});

test('Acquire selection, cancellation and rejection never play placement success',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const initial=structuredClone(states.acquire.find(s=>s.key==='setTile')!.view);
  await prepare(page,initial);
  const canvas=page.locator('[data-acquire-effects]'),tile=page.locator('[data-acquire-cell][aria-pressed="false"]').first();
  await tile.click();await expect(canvas).toHaveAttribute('data-acquire-motion','select');
  await tile.click();await expect(canvas).toHaveAttribute('data-acquire-motion','idle');
  await tile.click();await page.locator('[data-acquire-primary-action]').click();
  await expect(page.locator('[data-acquire-primary-action]')).toBeDisabled();
  expect(await page.evaluate(()=>(window as unknown as {acquireCommandCount:number}).acquireCommandCount)).toBe(1);
  await page.evaluate(()=>(window as unknown as {rejectAcquireCommand:()=>void}).rejectAcquireCommand());
  await expect(canvas).not.toHaveAttribute('data-acquire-motion','place');
  await expect(canvas).not.toHaveAttribute('data-acquire-motion','found');
  await expect(page.getByText('这个位置暂不可落地')).toBeVisible();
});
test('Acquire restored game does not replay historical company and reward effects',async({page})=>{
  await page.setViewportSize({width:1440,height:900});await prepare(page,frame('buyStock',7));
  await expect(page.locator('[data-acquire-effects]')).toHaveAttribute('data-acquire-motion','idle');
  await expect(page.getByRole('button',{name:'确认购买',exact:true})).toBeVisible();
});
