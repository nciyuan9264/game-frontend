import {test,expect} from '@playwright/test';
import {spawn,type ChildProcess} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import path from 'node:path';
import type {GoldMinerRoomView} from '../src/api/generated/game-platform';
let process:ChildProcess|undefined,directory='',engine='';
test.beforeEach(async()=>{directory=mkdtempSync(path.join(tmpdir(),'goldminer-feedback-'));const binary=path.join(directory,'engine');const env={...globalThis.process.env,GOROOT:'/usr/local/go',GOFLAGS:'-buildvcs=false',GOCACHE:'/tmp/goldminer-go-cache',GOLDMINER_PREVIEW_ADDR:'127.0.0.1:0'};await new Promise<void>((resolve,reject)=>{const child=spawn('go',['build','-o',binary,'./cmd/goldminer-preview'],{cwd:'../game-platform',env});let error='';child.stderr.on('data',s=>error+=String(s));child.on('exit',code=>code===0?resolve():reject(Error(error)))});process=spawn(binary,[],{env});engine=await new Promise<string>((resolve,reject)=>{process!.stdout!.on('data',s=>{const match=String(s).match(/GOLDMINER_PREVIEW_WS=(\S+)/);if(match)resolve(match[1])});process!.on('error',reject)});});
test.afterEach(()=>{process?.kill();if(directory)rmSync(directory,{recursive:true,force:true})});
async function api(page:import('@playwright/test').Page,maxPlayers:number,matchID:string){await page.route('**/pam-api/**',route=>{const url=new URL(route.request().url());const data=url.pathname.endsWith('/auth/profile')?{user_id:'preview-player',display_name:'矿友',roles:['player']}: {roomID:'PREVIEW-GOLDMINER',gameType:'goldminer',currentMatchID:matchID,maxPlayers,ownerPlayerID:'preview-player',visibility:'private',players:[],metrics:{goldminer:{progressCurrent:0,progressTotal:8}}};return route.fulfill({json:{status_code:200,message:'ok',data}})});}
test('render loop caches geometry while release ack precedes the authoritative view',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>{
  const state=window as unknown as {mineLayoutReads:number};state.mineLayoutReads=0;
  for(const property of ['clientWidth','clientHeight']){
   const descriptor=Object.getOwnPropertyDescriptor(Element.prototype,property)!;
   Object.defineProperty(Element.prototype,property,{...descriptor,get(){if((this as Element).classList.contains('gm-canvas-host'))state.mineLayoutReads++;return descriptor.get!.call(this)}});
  }
 });
 const frame=JSON.parse(readFileSync(new URL('../src/features/dev-preview/goldminer-single-fixture.json',import.meta.url),'utf8'));
 const d=frame.view.goldminer.roomData,p=d.miners['preview-player'];
 const now=Date.now();d.serverTime=new Date(now).toISOString();d.roundStart=d.serverTime;d.turnDeadline=new Date(now+60000).toISOString();d.rules.instantHooks=true;
 p.hook={phase:'swing',angle:0,length:48,speed:420,itemID:0,idleAt:String(now)};d.minerals=[];
 await api(page,1,frame.matchID);
 let confirmView:undefined|(()=>void),commandCount=0;
 await page.routeWebSocket(()=>true,socket=>{
  socket.send(JSON.stringify(frame));
  socket.onMessage(message=>{
   const command=JSON.parse(String(message));if(command.type!=='game_drop')return;commandCount++;
   socket.send(JSON.stringify({schemaVersion:2,type:'COMMAND_RESULT',roomID:frame.roomID,matchID:frame.matchID,seq:frame.seq,commandID:command.commandID,accepted:true}));
   confirmView=()=>{d.serverTime=new Date().toISOString();frame.seq++;p.hook={...p.hook,phase:'extend',length:48,angle:command.payload.goldminer.drop.angle};socket.send(JSON.stringify(frame))};
  });
 });
 await page.goto('/game/goldminer/match?roomID=PREVIEW-GOLDMINER');await expect(page.locator('canvas')).toBeVisible();
 await page.evaluate(()=>document.fonts.ready);
 const measure=()=>page.evaluate(()=>['[data-game-board-area]','[data-game-board-actions]'].map(selector=>{const r=document.querySelector(selector)!.getBoundingClientRect();return[r.x,r.y,r.width,r.height]}));
 const before=await measure();await page.getByRole('button',{name:'下钩',exact:true}).click();
 await expect.poll(()=>commandCount).toBe(1);await expect(page.getByRole('button',{name:'下钩',exact:true})).toBeDisabled();
 const reads=await page.evaluate(async()=>{const state=window as unknown as {mineLayoutReads:number};state.mineLayoutReads=0;for(let i=0;i<20;i++)await new Promise(requestAnimationFrame);return state.mineLayoutReads});
 expect(reads).toBe(0);
 await page.getByRole('button',{name:'放大矿场',exact:true}).click();
 await expect(page.locator('canvas')).toHaveAttribute('data-hook-phase','predicted');
 await expect(page.getByRole('button',{name:'下钩',exact:true})).toBeDisabled();expect(commandCount).toBe(1);
 const after=await measure();for(let i=0;i<2;i++)for(let j=0;j<4;j++)expect(Math.abs(before[i][j]-after[i][j])).toBeLessThanOrEqual(1);
 confirmView!();await expect(page.locator('canvas')).not.toHaveAttribute('data-hook-phase','predicted');
});
test('mineral follows contact through delayed ownership and resumes swing without an added pause',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>{
  const nativeFrame=requestAnimationFrame.bind(window),state=window as unknown as {miningRenderedAt?:number};
  window.requestAnimationFrame=callback=>nativeFrame(timestamp=>{
   const canvas=document.querySelector('canvas'),before=canvas?.dataset.miningHooks,at=performance.now();
   callback(timestamp);
   if(canvas&&canvas.dataset.miningHooks!==before)state.miningRenderedAt=at;
  });
 });
 const frame=JSON.parse(readFileSync(new URL('../src/features/dev-preview/goldminer-single-fixture.json',import.meta.url),'utf8'));
 const d=frame.view.goldminer.roomData,p=d.miners['preview-player'];
 const start=Date.now();d.serverTime=new Date(start).toISOString();d.roundStart=d.serverTime;d.turnDeadline=new Date(start+60000).toISOString();d.rules.instantHooks=true;p.hook={phase:'swing',angle:0,length:48,speed:420,itemID:0,idleAt:String(start)};d.minerals=[];
 await api(page,1,frame.matchID);
 let resetRound:undefined|(()=>void);
 await page.routeWebSocket(()=>true,ws=>{
  ws.send(JSON.stringify(frame));
  // Reset the round clock after fonts load so recovery starts with a deliberate angular gap.
  resetRound=()=>{const now=Date.now();d.round=2;d.serverTime=new Date(now).toISOString();d.roundStart=new Date(now-1000).toISOString();d.turnDeadline=new Date(now+59000).toISOString();p.hook.idleAt=String(now);frame.seq++;frame.view.goldminer.seq=frame.seq;d.phaseVersion=frame.seq;ws.send(JSON.stringify(frame))};
  ws.onMessage(message=>{
   const command=JSON.parse(String(message));if(command.type!=='game_drop')return;
   const angle=command.payload.goldminer.drop.angle;
   const send=()=>{d.serverTime=new Date().toISOString();frame.seq++;frame.view.goldminer.seq=frame.seq;d.phaseVersion=frame.seq;ws.send(JSON.stringify(frame))};
   d.minerals=[{id:1,kind:'small',x:p.x+Math.sin(angle)*120,y:p.y+Math.cos(angle)*120,baseX:p.x,radius:10,value:50,speed:100,owner:'',removed:false}];
   p.hook={...p.hook,phase:'extend',angle};send();
   ws.send(JSON.stringify({schemaVersion:2,type:'COMMAND_RESULT',roomID:frame.roomID,matchID:frame.matchID,seq:frame.seq,commandID:command.commandID,accepted:true}));
   setTimeout(()=>{p.hook={...p.hook,phase:'return',length:105,speed:100,itemID:1};d.minerals[0].owner='preview-player';send()},800);
   setTimeout(()=>{p.hook={...p.hook,phase:'swing',length:48,itemID:0,idleAt:String(Date.now())};d.minerals[0].removed=true;send()},1800);
  });
 });
 await page.goto('/game/goldminer/match?roomID=PREVIEW-GOLDMINER');await expect(page.locator('canvas')).toBeVisible();
 await page.evaluate(()=>document.fonts.ready);resetRound!();await expect(page.locator('.gm-status')).toContainText('第 2 / 8 回合');await page.evaluate(()=>new Promise(requestAnimationFrame));
 await page.getByRole('button',{name:'下钩',exact:true}).click();
 const samples=await page.locator('canvas').evaluate(async canvas=>{
  const frames:{at:number;hook:{x:number;y:number;phase:string;angle:number;itemID?:number;confirmedItemID?:number};item?:{x:number;y:number;owner?:string}}[]=[];const start=performance.now();
  while(performance.now()-start<3500){await new Promise(requestAnimationFrame);const hooks=JSON.parse(canvas.dataset.miningHooks||'{}'),items=JSON.parse(canvas.dataset.miningMinerals||'{}');if(hooks['preview-player'])frames.push({at:(window as unknown as {miningRenderedAt?:number}).miningRenderedAt??performance.now(),hook:hooks['preview-player'],item:items['1']})}return frames;
 });
 await test.info().attach('mineral-frames',{body:JSON.stringify(samples),contentType:'application/json'});
 let predicted=0,confirmed=0,following=0;const steps:number[]=[];
 for(let i=1;i<samples.length;i++){
  const a=samples[i-1],b=samples[i];
  if(b.hook.itemID&&!b.hook.confirmedItemID)predicted++;
  if(b.hook.confirmedItemID)confirmed++;
  if(a.item&&b.item){
   expect(Math.hypot(b.item.x-a.item.x,b.item.y-a.item.y)).toBeLessThanOrEqual((b.at-a.at)*.9+3);
   if(a.item.owner&&b.item.owner){expect(b.item.x-a.item.x).toBeCloseTo(b.hook.x-a.hook.x,5);expect(b.item.y-a.item.y).toBeCloseTo(b.hook.y-a.hook.y,5);following++}
  }
  if(a.hook.phase==='settle'&&b.hook.phase==='settle'&&Math.abs(b.hook.angle-a.hook.angle)>.0001)steps.push(Math.abs(b.hook.angle-a.hook.angle)/((b.at-a.at)/1000));
 }
 expect(predicted).toBeGreaterThan(5);expect(confirmed).toBeGreaterThan(5);expect(following).toBeGreaterThan(20);
 expect(steps).toHaveLength(0);
 await expect(page.getByRole('button',{name:'下钩',exact:true})).toBeEnabled();
});
for(const width of [390,1440])test(`round boundary blocks expired drops and reads the latest aim before a canvas frame ${width}`,async({page})=>{
 await page.setViewportSize({width,height:width<768?844:900});
 const frame=JSON.parse(readFileSync(new URL('../src/features/dev-preview/goldminer-single-fixture.json',import.meta.url),'utf8'));
 const d=frame.view.goldminer.roomData,p=d.miners['preview-player'];d.rules.instantHooks=true;d.minerals=[];
 let socket:import('@playwright/test').WebSocketRoute|undefined;
 const commands:{type:string;payload:{goldminer?:{drop?:{round:number;angle:number;aimAt:number}}}}[]=[];
 const round=(number:number,remaining:number)=>{const now=Date.now();d.round=number;d.serverTime=new Date(now-100).toISOString();d.roundStart=new Date(now-11000).toISOString();d.turnDeadline=new Date(now+remaining).toISOString();p.hook={phase:'swing',angle:0,length:48,speed:420,itemID:0,idleAt:String(now)};frame.seq++;d.phaseVersion=frame.seq};
 round(4,60000);await api(page,1,frame.matchID);
 await page.routeWebSocket(()=>true,ws=>{socket=ws;ws.send(JSON.stringify(frame));ws.onMessage(message=>commands.push(JSON.parse(String(message))))});
 await page.goto('/game/goldminer/match?roomID=PREVIEW-GOLDMINER');await expect(page.getByRole('button',{name:'下钩',exact:true})).toBeEnabled();
 const measure=()=>page.evaluate(()=>Array.from(document.querySelectorAll('[data-game-board-area],[data-game-action-panel]')).map(node=>{const r=node.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}));
 const before=await measure();expect(before.length).toBe(2);
 round(5,-1000);socket!.send(JSON.stringify(frame));
 await expect(page.locator('.gm-actions [role="status"]')).toContainText('正在同步下一回合');await expect(page.getByRole('button',{name:'下钩',exact:true})).toBeDisabled();
 await page.evaluate(()=>{const button=Array.from(document.querySelectorAll('button')).find(button=>button.textContent?.trim()==='下钩')!;button.disabled=false;button.click()});await page.keyboard.press('Space');
 expect(commands.filter(command=>command.type==='game_drop')).toEqual([]);
 round(6,60000);socket!.send(JSON.stringify(frame));await expect(page.getByRole('button',{name:'下钩',exact:true})).toBeEnabled();
 await page.evaluate(async()=>{const state=window as unknown as {nativeMiningRAF:typeof requestAnimationFrame;pendingMiningFrames:FrameRequestCallback[]};state.nativeMiningRAF=window.requestAnimationFrame;state.pendingMiningFrames=[];window.requestAnimationFrame=callback=>state.pendingMiningFrames.push(callback);await new Promise(state.nativeMiningRAF);await new Promise(state.nativeMiningRAF)});
 round(7,-1000);socket!.send(JSON.stringify(frame));await expect(page.locator('.gm-status')).toContainText('第 7 / 8 回合');
 await page.evaluate(()=>Array.from(document.querySelectorAll('button')).find(button=>button.textContent?.trim()==='下钩')!.click());
 expect(commands.filter(command=>command.type==='game_drop')).toEqual([]);
 round(8,60000);d.roundStart=new Date(Date.now()-500).toISOString();socket!.send(JSON.stringify(frame));
 await expect(page.locator('.gm-status')).toContainText('第 8 / 8 回合');
 await page.evaluate(()=>{const button=Array.from(document.querySelectorAll('button')).find(button=>button.textContent?.trim()==='下钩')!;button.disabled=false;button.click()});
 await expect.poll(()=>commands.filter(command=>command.type==='game_drop').length).toBe(1);
 const aim=commands.find(command=>command.type==='game_drop')!.payload.goldminer!.drop!;
 expect(aim.round).toBe(8);expect(Date.now()-aim.aimAt).toBeLessThan(500);
 expect(aim.angle).toBeCloseTo(Math.sin((aim.aimAt-Date.parse(d.roundStart))/1000*1.45)*1.15,8);
 await page.evaluate(()=>{const state=window as unknown as {nativeMiningRAF:typeof requestAnimationFrame;pendingMiningFrames:FrameRequestCallback[]};window.requestAnimationFrame=state.nativeMiningRAF;for(const callback of state.pendingMiningFrames)requestAnimationFrame(callback)});
 await expect.poll(()=>page.locator('canvas').evaluate(canvas=>Number(canvas.dataset.hookLength))).toBeGreaterThan(48);
 const after=await measure();for(let i=0;i<before.length;i++)for(const key of ['x','y','width','height'] as const)expect(Math.abs(after[i][key]-before[i][key])).toBeLessThanOrEqual(1);
});
test('eight rounds keep extending past stale moving-mineral predictions',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const frame=JSON.parse(readFileSync(new URL('../src/features/dev-preview/goldminer-single-fixture.json',import.meta.url),'utf8'));
 const d=frame.view.goldminer.roomData,p=d.miners['preview-player'];d.rules.instantHooks=true;
 let socket:import('@playwright/test').WebSocketRoute|undefined;
 const send=(lag=0)=>{d.serverTime=new Date(Date.now()-lag).toISOString();frame.seq++;frame.view.goldminer.seq=frame.seq;d.phaseVersion=frame.seq;socket!.send(JSON.stringify(frame))};
 const setRound=(round:number,lag=0)=>{d.round=round;d.roundStart=new Date(Date.now()-lag).toISOString();d.turnDeadline=new Date(Date.now()+60000).toISOString();p.hook={phase:'swing',angle:0,length:48,speed:420,itemID:0,idleAt:String(Date.now()-lag)};d.minerals=[{id:1,kind:'mole',x:p.x,y:p.y+60,baseX:p.x,radius:20,value:100,speed:100,owner:'',removed:false}]};
 setRound(1);await api(page,1,frame.matchID);
 await page.routeWebSocket(()=>true,ws=>{socket=ws;send();ws.onMessage(message=>{const command=JSON.parse(String(message));if(command.type!=='game_drop')return;const {angle,aimAt}=command.payload.goldminer.drop;const age=Date.now()-aimAt;const expected=Math.sin((aimAt-Date.parse(d.roundStart))/1000*1.45)*1.15;const accepted=age>=-40&&age<=500&&Math.abs(angle-expected)<=.04;if(accepted){p.hook.phase='extend';p.hook.angle=angle;send()}ws.send(JSON.stringify({schemaVersion:2,type:'COMMAND_RESULT',roomID:frame.roomID,matchID:frame.matchID,seq:frame.seq,commandID:command.commandID,accepted,message:accepted?'':'下钩瞄准已过期，请重试'}))})});
 await page.goto('/game/goldminer/match?roomID=PREVIEW-GOLDMINER');await expect(page.locator('canvas')).toBeVisible();
 for(let round=1;round<=8;round++){
  if(round>1){const lag=round>=5?1000:0;setRound(round,lag);send(lag)}
  await expect(page.getByRole('button',{name:'下钩',exact:true})).toBeEnabled();await page.getByRole('button',{name:'下钩',exact:true}).click();
  const samples=await page.locator('canvas').evaluate(async canvas=>{const samples:{length:number;phase:string}[]=[];for(let n=0;n<15;n++){await new Promise(requestAnimationFrame);samples.push({length:Number(canvas.dataset.hookLength),phase:canvas.dataset.hookPhase!})}return samples});
  for(let n=1;n<samples.length;n++){expect(samples[n].length).toBeGreaterThanOrEqual(48);expect(samples[n].length).toBeGreaterThanOrEqual(samples[n-1].length);expect(['predicted','extend']).toContain(samples[n].phase)}
  expect(samples.at(-1)!.length).toBeGreaterThan(100);
 }
});
for(const width of [390,1440])test(`idle hook has visible moving pixels at ${width}`,async({page})=>{await page.setViewportSize({width,height:width<768?844:900});const frame=JSON.parse(readFileSync(new URL('../src/features/dev-preview/goldminer-single-fixture.json',import.meta.url),'utf8'));const d=frame.view.goldminer.roomData;d.serverTime=new Date().toISOString();d.roundStart=d.serverTime;d.turnDeadline=new Date(Date.now()+60000).toISOString();d.miners['preview-player'].hook.length=0;await api(page,1,frame.matchID);await page.routeWebSocket(()=>true,s=>s.send(JSON.stringify(frame)));await page.goto('/game/goldminer/match?roomID=PREVIEW-GOLDMINER');await expect(page.locator('canvas')).toBeVisible();await page.evaluate(()=>document.fonts.ready);
 const pixels=()=>page.locator('canvas').evaluate((canvas:HTMLCanvasElement)=>{const ctx=canvas.getContext('2d')!,ratio=canvas.width/canvas.clientWidth,start=Math.floor(canvas.height*136/600+5*ratio),height=Math.min(canvas.height-start,Math.floor(40*ratio));const rgba=ctx.getImageData(0,start,canvas.width,height).data;const points:number[]=[];for(let i=0;i<rgba.length;i+=4)if(rgba[i]===255&&rgba[i+1]===227&&rgba[i+2]===51)points.push(i/4);return points.join(',')});await expect.poll(pixels).not.toBe('');const first=await pixels();await expect.poll(pixels,{timeout:4000}).not.toBe(first);});
test('a zero-cash miner buys personal strength with team funds in a real cooperative game',async({page})=>{test.setTimeout(90000);await page.setViewportSize({width:390,height:844});await api(page,8,'preview-goldminer-r1');await page.addInitScript(engine=>{const Native=window.WebSocket;window.WebSocket=class extends Native{constructor(_url:string|URL){super(engine);(window as unknown as {mineSocket:WebSocket}).mineSocket=this}}},engine);let view:GoldMinerRoomView|undefined;const acks=new Map<string,boolean>();page.on('websocket',socket=>socket.on('framereceived',frame=>{const packet=JSON.parse(String(frame.payload));if(packet.view?.goldminer)view=packet.view.goldminer;if(packet.type==='COMMAND_RESULT')acks.set(packet.commandID,packet.accepted)}));await page.goto('/game/goldminer/match?roomID=PREVIEW-GOLDMINER');await expect(page.getByRole('button',{name:'开始采矿',exact:true})).toBeVisible();
 const send=async(type:string,payload:unknown)=>{const commandID=crypto.randomUUID();await page.evaluate(command=>(window as unknown as {mineSocket:WebSocket}).mineSocket.send(JSON.stringify(command)),{schemaVersion:2,commandID,matchID:'preview-goldminer-r1',type,payload});await expect.poll(()=>acks.get(commandID)).toBe(true)};
 for(let seatIndex=1;seatIndex<8;seatIndex++)await send('match_add_ai',{common:{matchSeat:{seatIndex}}});await send('game_configure',{goldminer:{configure:{mode:'cooperative',rules:{roundSeconds:20,shopSeconds:60,targets:[50,100,150,200,250,300,350,400],cooperativeTargets:[50,100,150,200,250,300,350,400]}}}});await page.getByRole('button',{name:'开始采矿',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'确认开局',exact:true}).click();await expect.poll(()=>view?.roomData.gameStatus,{timeout:35000}).toBe('shop');expect(view!.roomData.miners['preview-player'].money).toBe(0);const total=()=>Object.values(view!.roomData.miners).reduce((sum,p)=>sum+p.money,0);const before=total();expect(before).toBeGreaterThanOrEqual(250);await page.getByRole('button',{name:'购买道具',exact:true}).click();const dialog=page.getByRole('dialog',{name:'矿场商店'});await expect(dialog.getByText(/团队资金/)).toBeVisible();const strength=dialog.locator('.gm-shop>article').filter({has:page.getByRole('heading',{name:/力量药水/})}).getByRole('button',{name:'购买',exact:true});await expect(strength).toBeEnabled();await strength.click();await expect.poll(()=>view?.roomData.miners['preview-player'].nextBuffs.strength).toBe(true);expect(total()).toBe(before-250);});

test('drop starts locally while outgoing packets are delayed 300ms',async({page})=>{
 await api(page,1,'preview-goldminer-r1');
 await page.addInitScript(engine=>{const Native=window.WebSocket;window.WebSocket=class extends Native{constructor(_url:string|URL){super(engine);(window as unknown as {mineSocket:WebSocket}).mineSocket=this}send(data:string|ArrayBufferLike|Blob|ArrayBufferView){let drop=false;if(typeof data==='string')drop=JSON.parse(data).type==='game_drop';if(drop)window.setTimeout(()=>super.send(data),300);else super.send(data)}}},engine);
 const messages:{type?:string;accepted?:boolean;view?:{goldminer:GoldMinerRoomView}}[]=[];page.on('websocket',s=>s.on('framereceived',f=>messages.push(JSON.parse(String(f.payload)))));
 await page.goto('/game/goldminer/match?roomID=PREVIEW-GOLDMINER');await page.getByRole('button',{name:'开始采矿',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'确认开局',exact:true}).click();await expect(page.locator('canvas')).toBeVisible();
 await expect(page.getByRole('button',{name:'下钩',exact:true})).toBeEnabled();const feedback=await page.evaluate(async()=>{const start=performance.now();(Array.from(document.querySelectorAll('button')).find(b=>b.textContent?.trim()==='下钩')!).click();await new Promise(requestAnimationFrame);return {elapsed:performance.now()-start,phase:document.querySelector('canvas')!.dataset.hookPhase,length:Number(document.querySelector('canvas')!.dataset.hookLength)}});expect(feedback.elapsed).toBeLessThan(100);expect(feedback.phase).toBe('predicted');expect(feedback.length).toBeGreaterThanOrEqual(48);
 await expect.poll(()=>messages.filter(m=>m.view?.goldminer).at(-1)?.view.goldminer.roomData.miners['preview-player'].hook.phase).not.toBe('swing');
});

test('eight miners keep continuous hooks across jittered snapshots and complete haul cycles',async({page})=>{
 await page.addInitScript(()=>{
  const nativeFrame=requestAnimationFrame.bind(window),state=window as unknown as {miningRenderedAt?:number};
  window.requestAnimationFrame=callback=>nativeFrame(timestamp=>{
   const canvas=document.querySelector('canvas'),before=canvas?.dataset.miningHooks,at=performance.now();
   callback(timestamp);
   if(canvas&&canvas.dataset.miningHooks!==before)state.miningRenderedAt=at;
  });
 });
 test.setTimeout(90000);await page.setViewportSize({width:390,height:844});await api(page,8,'preview-goldminer-r1');
 await page.addInitScript(engine=>{const Native=window.WebSocket;window.WebSocket=class extends Native{private arrival=0;constructor(_url:string|URL){super(engine);(window as unknown as {mineSocket:WebSocket}).mineSocket=this}set onmessage(listener:WebSocket['onmessage']){super.onmessage=listener?event=>{const delay=[0,180,40,220,70,120][this.arrival++%6];window.setTimeout(()=>listener.call(this,event),delay)}:null}get onmessage(){return super.onmessage}}},engine);
 const acks=new Map<string,boolean>();page.on('websocket',socket=>socket.on('framereceived',frame=>{const packet=JSON.parse(String(frame.payload));if(packet.type==='COMMAND_RESULT')acks.set(packet.commandID,packet.accepted)}));await page.goto('/game/goldminer/match?roomID=PREVIEW-GOLDMINER');await expect(page.getByRole('button',{name:'开始采矿',exact:true})).toBeVisible();
 const send=async(type:string,payload:unknown)=>{const commandID=crypto.randomUUID();await page.evaluate(command=>(window as unknown as {mineSocket:WebSocket}).mineSocket.send(JSON.stringify(command)),{schemaVersion:2,commandID,matchID:'preview-goldminer-r1',type,payload});await expect.poll(()=>acks.get(commandID)).toBe(true)};
 for(let seatIndex=1;seatIndex<8;seatIndex++)await send('match_add_ai',{common:{matchSeat:{seatIndex}}});await send('game_configure',{goldminer:{configure:{mode:'cooperative',rules:{roundSeconds:30,shopSeconds:5,targets:[100000,200000,300000,400000,500000,600000,700000,800000],cooperativeTargets:[100000,200000,300000,400000,500000,600000,700000,800000]}}}});
 await page.getByRole('button',{name:'开始采矿',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'确认开局',exact:true}).click();await expect(page.getByRole('button',{name:'下钩',exact:true})).toBeEnabled();await page.getByRole('button',{name:'下钩',exact:true}).click();
 const samples=await page.locator('canvas').evaluate(async(canvas:HTMLCanvasElement)=>{const samples:{at:number;hooks:Record<string,{x:number;y:number;length:number;phase:string;grip:number}>}[]=[];const start=performance.now();while(performance.now()-start<8000){await new Promise(requestAnimationFrame);samples.push({at:(window as unknown as {miningRenderedAt?:number}).miningRenderedAt??performance.now(),hooks:JSON.parse(canvas.dataset.miningHooks||'{}')})}return samples});expect(samples.length).toBeGreaterThan(100);
 const freezes:Record<string,number>={};let moving=0,gripping=0;for(let i=1;i<samples.length;i++){const a=samples[i-1],b=samples[i];for(const id of Object.keys(a.hooks)){const x=a.hooks[id],y=b.hooks[id];if(!y)continue;expect(y.length).toBeGreaterThanOrEqual(48);const distance=Math.hypot(y.x-x.x,y.y-x.y);if(distance>0.01)moving++;if(['contact','return'].includes(y.phase)&&Math.abs(y.grip-x.grip)>0.0001)gripping++;if(id!=='preview-player'&&y.length>100&&['extend','return'].includes(y.phase)){freezes[id]=distance<0.0001?(freezes[id]??0)+1:0;expect(freezes[id],`${id} stopped mid-flight`).toBeLessThan(6)}else freezes[id]=0;expect(distance,`${id} at ${b.at}`).toBeLessThanOrEqual((b.at-a.at)*.9+3)}}expect(moving).toBeGreaterThan(100);expect(gripping).toBeGreaterThan(0);await page.screenshot({path:'/tmp/goldminer-stable-jitter-390.png'});
});
