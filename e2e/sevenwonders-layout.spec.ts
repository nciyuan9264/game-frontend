import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
const views = JSON.parse(readFileSync(new URL('./fixtures/sevenwonders-layout.json', import.meta.url), 'utf8'));
const fixture = views as unknown as Record<string, { playerId: string; roomData: { age: number; turnNumber: number; currentPlayer: string; legalMoves: {cardID:string;mode:string;affordable:boolean}[] } }>;
async function open(page: Page, width: number, height: number, initialKey = 'age-1') {
 await page.setViewportSize({width,height});
 const initial=fixture[initialKey];
 await page.route('**/pam-api/**', route=>{
  const path=new URL(route.request().url()).pathname;
  const profile={user_id:initial.playerId,display_name:'预览玩家',email:'preview@gamebus.online',avatar:'',roles:['player']};
  const room={roomID:'PREVIEW-SEVENWONDERS',gameType:'sevenwonders',status:'playing',visibility:'public',ownerUserID:'preview-player',ownerPlayerID:'preview-player',maxPlayers:2,playerCount:2,currentMatchID:'preview-sevenwonders-r1',currentMatchStatus:'running',nextRoundNo:2,players:[{userID:'preview-player',playerID:'preview-player',displayName:'预览玩家',online:true,ready:true,ai:false,seatIndex:0},{userID:'preview-rival',playerID:'preview-rival',displayName:'文明对手',online:true,ready:true,ai:false,seatIndex:1}],metrics:{sevenwonders:{progressCurrent:0,progressTotal:60}},createdAt:'2026-12-24T12:00:00Z',updatedAt:'2026-12-24T12:00:00Z'};
  const data=path.endsWith('/profile')?profile:path.includes('acquisition-survey')?{completed:true,options:[]}:path.includes('/rooms/')?room:{};
  return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({status_code:0,message:'ok',data})});
 });
 await page.addInitScript((view) => {
  const state = window as unknown as { __swSocket?: WebSocket; __swHold?: boolean; __swCommand?: {commandID:string}; __swEmit?: (view: unknown) => void };
  let sequence=20;
  class Socket {
   static CONNECTING=0;static OPEN=1;static CLOSING=2;static CLOSED=3;
   readyState=0;url:string;onopen:((event:Event)=>void)|null=null;onmessage:((event:MessageEvent)=>void)|null=null;onclose:((event:CloseEvent)=>void)|null=null;onerror:((event:Event)=>void)|null=null;
   constructor(url:string|URL){this.url=String(url);state.__swSocket=this as unknown as WebSocket;setTimeout(()=>{this.readyState=1;this.onopen?.(new Event('open'));state.__swEmit?.(view)})}
   send(message:string){const command=JSON.parse(message);state.__swCommand=command;if(state.__swHold)return;setTimeout(()=>this.onmessage?.(new MessageEvent('message',{data:JSON.stringify({schemaVersion:2,type:'COMMAND_RESULT',roomID:'PREVIEW-SEVENWONDERS',matchID:'preview-sevenwonders-r1',seq:sequence,commandID:command.commandID,accepted:false,message:'布局场景只读，未提交真实游戏'})})))}
   close(){this.readyState=3;this.onclose?.(new CloseEvent('close'))}
  }
  window.WebSocket=Socket as unknown as typeof WebSocket;
  state.__swEmit=(view:unknown)=>state.__swSocket?.onmessage?.(new MessageEvent('message',{data:JSON.stringify({schemaVersion:2,type:'ROOM_SYNC',roomID:'PREVIEW-SEVENWONDERS',matchID:'preview-sevenwonders-r1',seq:++sequence,view:{sevenwonders:view}})}));
 },initial);
 await page.goto('/game/sevenwonders/match?roomID=PREVIEW-SEVENWONDERS');
 await expect(page.locator('[data-sw-board]')).toBeVisible();
 await page.evaluate(()=>document.fonts.ready);
}
async function emit(page: Page, key: string) {
 await page.evaluate(view=>(window as unknown as {__swEmit:(view:unknown)=>void}).__swEmit(view),fixture[key]);
 await expect(page.locator('.sw-task')).toContainText(`时代 ${['','I','II','III'][fixture[key].roomData.age]}`);
}
async function geometry(page: Page) {
 return page.evaluate(()=>Object.fromEntries(['[data-sw-board]','[data-game-board-area]','[data-game-board-actions]','[data-game-primary-action]'].map(selector=>{const r=document.querySelector(selector)!.getBoundingClientRect();return [selector,{x:r.x,y:r.y,w:r.width,h:r.height}]})));
}
function stable(before: Awaited<ReturnType<typeof geometry>>, after: Awaited<ReturnType<typeof geometry>>) {for(const name of Object.keys(before))for(const key of ['x','y','w','h'] as const)expect(Math.abs(before[name][key]-after[name][key]),`${name} ${key}`).toBeLessThanOrEqual(1)}
for(const [width,height] of [[320,568],[320,800],[320,640],[320,641],[360,640],[360,641],[390,640],[390,641],[390,760],[390,761],[360,800],[390,844],[700,844],[767,844],[768,844],[1024,768],[1440,900],[1920,1080],[2560,1440]])test(`Seven Wonders complete ages and stable decisions ${width}×${height}`,async({page})=>{
 await open(page,width,height);
 for(const age of [1,2,3]){
  await emit(page,`age-${age}`);await page.waitForTimeout(80);
  const before=await geometry(page);
  const cards=await page.locator('.sw-slot').evaluateAll(nodes=>nodes.map(n=>{const box=n.getBoundingClientRect(),card=n.querySelector('.sw-building')!;return {w:box.width,h:box.height,y:box.top,border:parseFloat(getComputedStyle(card).borderTopWidth),ring:getComputedStyle(n).boxShadow}}));
  expect(cards.every(card=>card.border<=1&&card.ring==='none')).toBe(true);
  if(width===390&&height===844){expect(cards[0].h/cards[0].w).toBeGreaterThan(1.6);const tops=[...new Set(cards.map(card=>Math.round(card.y*1000)/1000))].sort((a,b)=>a-b);expect((tops[1]-tops[0])/cards[0].w).toBeGreaterThan(.6)}
  if(width===390&&height===844)await page.locator('.sw-table').screenshot({path:test.info().outputPath(`board-age-${age}-390.png`),animations:'disabled'});
  await expect(page.locator('.sw-candidate-row,.sw-card-marker')).toHaveCount(0);
  const backs=await page.locator('.sw-slot:disabled').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).opacity));expect(backs.length).toBeGreaterThan(0);expect(backs.every(opacity=>opacity==='1')).toBe(true);
  await expect(page.getByRole('button',{name:'请选择一张可取建筑',exact:true})).toHaveCount(0);
  const resourceLine=await page.locator('.sw-resource-bar>button').evaluate(n=>{const parts=[...n.children].map(c=>c.getBoundingClientRect());return Math.max(...parts.map(r=>r.top+r.height/2))-Math.min(...parts.map(r=>r.top+r.height/2))});
  expect(resourceLine).toBeLessThanOrEqual(2);
  if(width<768){const names=await page.locator('.sw-slot.sw-accessible .sw-card-caption strong').evaluateAll(nodes=>nodes.map(n=>({size:parseFloat(getComputedStyle(n).fontSize),wrap:getComputedStyle(n).whiteSpace})));expect(names.every(n=>n.size<=10&&n.wrap==='nowrap')).toBe(true)}
  const bounds=await page.evaluate(()=>{const root=document.querySelector('[data-game-match-viewport]')!.getBoundingClientRect(),board=document.querySelector('[data-sw-board]')!.getBoundingClientRect();const slots=[...document.querySelectorAll('.sw-slot')].map(n=>n.getBoundingClientRect());return {root:{w:root.width,h:root.height,y:root.y},doc:document.documentElement.scrollHeight,slotCount:slots.length,contained:slots.every(r=>r.left>=board.left-1&&r.top>=board.top-1&&r.right<=board.right+1&&r.bottom<=board.bottom+1),resource:document.querySelector('[data-sw-resource-bar]')!.getBoundingClientRect().bottom,primary:document.querySelector('[data-game-primary-action]')!.getBoundingClientRect().bottom}});
  expect(bounds.root.w).toBeLessThanOrEqual(Math.min(width,1700)+1);expect(bounds.doc).toBeLessThanOrEqual(height+1);expect(bounds.slotCount).toBe(20);expect(bounds.contained).toBe(true);expect(bounds.primary).toBeLessThanOrEqual(height+1);expect(bounds.resource).toBeLessThan(height);
  const costs=await page.locator('.sw-slot.sw-accessible .sw-cost').evaluateAll(nodes=>nodes.map(n=>{const box=n.closest('.sw-slot')!.getBoundingClientRect(),r=n.getBoundingClientRect(),parts=[...n.children].map(c=>c.getBoundingClientRect());return {label:n.getAttribute('aria-label'),visible:getComputedStyle(n).display!=='none'&&r.width>0&&r.height>0,contained:parts.every(p=>p.left>=box.left-1&&p.right<=box.right+1&&p.top>=box.top-1&&p.bottom<=box.bottom+1)}}));
  expect(costs.length).toBeGreaterThan(0);expect(costs.every(c=>c.visible&&c.contained&&!!c.label)).toBe(true);
  const namesContained=await page.locator('.sw-slot.sw-accessible .sw-card-caption strong').evaluateAll(nodes=>nodes.every(n=>{const box=n.closest('.sw-slot')!.getBoundingClientRect(),r=n.getBoundingClientRect();return r.top>=box.top-1&&r.bottom<=box.bottom+1}));expect(namesContained).toBe(true);
  await page.locator('.sw-slot.sw-accessible').first().click();
  if(width<768)await expect(page.getByRole('dialog')).toBeVisible();
  stable(before,await geometry(page));
  const scope=width<768?page.getByRole('dialog'):page.locator('[data-game-board-actions]');
  if(width<768)await scope.evaluate(n=>Promise.all(n.getAnimations({subtree:true}).map(animation=>animation.finished.catch(()=>{}))));
  const footer=width<768?await scope.locator('[data-game-dialog-footer]').boundingBox():null;
  await scope.getByRole('tab',{name:'修建奇迹',exact:true}).click();stable(before,await geometry(page));
  if(footer){const after=await scope.locator('[data-game-dialog-footer]').boundingBox();for(const key of ['x','y','width','height'] as const)expect(Math.abs(footer[key]-after![key])).toBeLessThanOrEqual(1)}
  await scope.getByRole('tab',{name:'弃牌换币',exact:true}).click();stable(before,await geometry(page));
  if(footer){const after=await scope.locator('[data-game-dialog-footer]').boundingBox();for(const key of ['x','y','width','height'] as const)expect(Math.abs(footer[key]-after![key])).toBeLessThanOrEqual(1)}
  await page.evaluate(()=>(window as unknown as {__swHold:boolean}).__swHold=true);
  await scope.getByRole('button',{name:/确认弃牌/}).click();stable(before,await geometry(page));
  await page.evaluate(()=>{const w=window as unknown as {__swSocket:WebSocket;__swCommand:{commandID:string};__swHold:boolean};w.__swHold=false;w.__swSocket.onmessage?.(new MessageEvent('message',{data:JSON.stringify({schemaVersion:2,type:'COMMAND_RESULT',roomID:'PREVIEW-SEVENWONDERS',matchID:'preview-sevenwonders-r1',seq:99,commandID:w.__swCommand.commandID,accepted:false,message:'布局测试未提交到真实房间'})}))});
  await emit(page,`age-${age}-after`);stable(before,await geometry(page));
  if([320,390,1440].includes(width))await page.screenshot({path:test.info().outputPath(`age-${age}-${width}.png`)});
 }
});
test('city gallery, all wonder pictures, timer position and forced phases',async({page})=>{
 await open(page,390,844);await emit(page,'age-3');
 await expect(page.locator('[data-game-match-topbar] [data-game-turn-countdown]').first()).toBeVisible();await expect(page.locator('.sw-task [data-game-turn-countdown]')).toHaveCount(0);
 await page.locator('.sw-player-strip>button').first().click();await expect(page.getByRole('dialog')).toBeVisible();await expect(page.locator('.sw-city-panel')).toBeVisible();
 const spacing=await page.locator('.sw-city-panel').evaluate(n=>parseFloat(getComputedStyle(n).gap));expect(spacing).toBeGreaterThanOrEqual(20);
 const typography=await page.locator('.sw-resource-details').evaluate(n=>({body:getComputedStyle(n.querySelector('p')!).fontWeight,title:getComputedStyle(n.querySelector('h3')!).fontWeight,number:getComputedStyle(n.querySelector('dd strong')!).fontWeight}));expect(typography).toEqual({body:'400',title:'500',number:'600'});
 await expect(page.locator('.sw-city-progress')).toContainText('立即获得 6 金币与 4 分');
 await expect(page.locator('.sw-city-wonders [data-sw-wonder-cost]')).toHaveCount(4);
 await expect(page.locator('.sw-city-wonders .sw-wonder-effect')).toHaveCount(4);
 await page.locator('.sw-progress-reference>summary').click();await expect(page.locator('.sw-progress-reference')).toContainText('未来建造红色建筑额外获得一面盾牌');
 await page.screenshot({path:test.info().outputPath('city-390.png')});await page.getByRole('button',{name:'关闭面板',exact:true}).click();
 const before=await geometry(page);
 for(const key of ['choose_progress','resolve_wonder','choose_starter']){await page.evaluate(view=>(window as unknown as {__swEmit:(v:unknown)=>void}).__swEmit(view),fixture[key]);stable(before,await geometry(page));await expect(page.locator('[data-game-primary-action] button')).toBeVisible()}
});

async function releaseCommand(page: Page) {
 await page.evaluate(()=>{const w=window as unknown as {__swSocket:WebSocket;__swCommand:{commandID:string};__swHold:boolean};w.__swHold=false;w.__swSocket.onmessage?.(new MessageEvent('message',{data:JSON.stringify({schemaVersion:2,type:'COMMAND_RESULT',roomID:'PREVIEW-SEVENWONDERS',matchID:'preview-sevenwonders-r1',seq:99,commandID:w.__swCommand.commandID,accepted:false,message:'选择界面测试，不会提交到真实房间'})}))});
}
for(const [width,height] of [[320,568],[360,800],[390,844],[390,640],[390,641],[1440,900]])for(const phase of ['choose_progress','resolve_wonder','choose_starter'])test(`complete forced choices ${phase} ${width}×${height}`,async({page})=>{
 await open(page,width,height,phase);
 const mobile=width<768;
 const scope=mobile?page.getByRole('dialog'):page.locator('[data-game-board-actions]');
 await expect(scope.locator('[data-sw-forced-task]')).toBeVisible();
 if(mobile)await scope.evaluate(n=>Promise.all(n.getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{}))));
 const before=await geometry(page),footer=mobile?await scope.locator('[data-game-dialog-footer]').boundingBox():null;
 const choices=scope.locator('[data-sw-task-choice]');expect(await choices.count()).toBeGreaterThan(0);
 for(let i=0;i<await choices.count();i++){
  const choice=choices.nth(i);await choice.scrollIntoViewIfNeeded();
  const bounds=await choice.evaluate(n=>{const r=n.getBoundingClientRect(),body=n.closest('[data-game-dialog-body],[data-game-action-body]')!.getBoundingClientRect();return {h:r.height,w:r.width,top:r.top-body.top,bottom:body.bottom-r.bottom}});
  expect(bounds.h).toBeGreaterThanOrEqual(44);expect(bounds.w).toBeGreaterThanOrEqual(44);expect(bounds.top).toBeGreaterThanOrEqual(-1);expect(bounds.bottom).toBeGreaterThanOrEqual(-1);
  await choice.click();await expect(choice).toHaveAttribute('aria-pressed','true');stable(before,await geometry(page));
  if(footer){const after=await scope.locator('[data-game-dialog-footer]').boundingBox();for(const key of ['x','y','width','height'] as const)expect(Math.abs(after![key]-footer[key])).toBeLessThanOrEqual(1)}
 }
 if([320,390].includes(width))await scope.screenshot({path:test.info().outputPath(`${phase}-${width}.png`),animations:'disabled'});
 const confirm=scope.locator(mobile?'[data-game-dialog-footer]>button':'[data-game-primary-action]>button');await expect(confirm).toBeEnabled();await page.evaluate(()=>(window as unknown as {__swHold:boolean}).__swHold=true);await confirm.click();await expect(confirm).toBeDisabled();
 stable(before,await geometry(page));if(mobile)await expect(page.getByRole('dialog')).toBeVisible();
 const command=await page.evaluate(()=>(window as unknown as {__swCommand:{type:string;payload:{sevenwonders:Record<string,Record<string,unknown>>}}}).__swCommand);
 const action=phase==='choose_progress'?'chooseProgress':phase==='resolve_wonder'?'resolveWonder':'chooseStarter';
 const field=phase==='choose_progress'?'tokenID':phase==='resolve_wonder'?'cardID':'playerID';
 expect(command.type).toBe(phase==='choose_progress'?'game_choose_progress':phase==='resolve_wonder'?'game_resolve_wonder':'game_choose_starter');
 expect(command.payload.sevenwonders[action][field]).toBe(await choices.last().getAttribute('data-sw-task-choice'));
 expect(command.payload.sevenwonders[action].turnNumber).toBe(fixture[phase].roomData.turnNumber);
 await releaseCommand(page);await expect(confirm).toBeEnabled();stable(before,await geometry(page));
 if(footer){const after=await scope.locator('[data-game-dialog-footer]').boundingBox();for(const key of ['x','y','width','height'] as const)expect(Math.abs(after![key]-footer[key])).toBeLessThanOrEqual(1)}
 if(mobile){await page.getByRole('button',{name:'关闭面板',exact:true}).click();stable(before,await geometry(page));await expect(page.getByRole('dialog')).toHaveCount(0);await page.locator('[data-game-primary-action] button').click();await expect(page.getByRole('dialog')).toBeVisible();stable(before,await geometry(page))}
});
