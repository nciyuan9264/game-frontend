import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
const views = JSON.parse(readFileSync(new URL('./fixtures/sevenwonders-layout.json', import.meta.url), 'utf8'));
const fixture = views as unknown as Record<string, { playerId: string; roomData: { age: number; turnNumber: number; currentPlayer: string; legalMoves: {cardID:string;mode:string;affordable:boolean}[] } }>;
async function open(page: Page, width: number, height: number) {
 await page.setViewportSize({width,height});
 const initial=fixture['age-1'];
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
for(const [width,height] of [[320,568],[360,800],[390,844],[700,844],[767,844],[768,844],[1024,768],[1440,900],[1920,1080],[2560,1440]])test(`Seven Wonders complete ages and stable decisions ${width}×${height}`,async({page})=>{
 await open(page,width,height);
 for(const age of [1,2,3]){
  await emit(page,`age-${age}`);await page.waitForTimeout(80);
  const before=await geometry(page);
  const bounds=await page.evaluate(()=>{const root=document.querySelector('[data-game-match-viewport]')!.getBoundingClientRect(),board=document.querySelector('[data-sw-board]')!.getBoundingClientRect();const slots=[...document.querySelectorAll('.sw-slot')].map(n=>n.getBoundingClientRect());return {root:{w:root.width,h:root.height,y:root.y},doc:document.documentElement.scrollHeight,slotCount:slots.length,contained:slots.every(r=>r.left>=board.left-1&&r.top>=board.top-1&&r.right<=board.right+1&&r.bottom<=board.bottom+1),resource:document.querySelector('[data-sw-resource-bar]')!.getBoundingClientRect().bottom,primary:document.querySelector('[data-game-primary-action]')!.getBoundingClientRect().bottom}});
  expect(bounds.root.w).toBeLessThanOrEqual(Math.min(width,1700)+1);expect(bounds.doc).toBeLessThanOrEqual(height+1);expect(bounds.slotCount).toBe(20);expect(bounds.contained).toBe(true);expect(bounds.primary).toBeLessThanOrEqual(height+1);expect(bounds.resource).toBeLessThan(height);
  await page.locator('[data-game-action-body] .sw-candidate-row button').filter({hasText:''}).first().click();
  if(width<768)await expect(page.getByRole('dialog')).toBeVisible();
  stable(before,await geometry(page));
  const scope=width<768?page.getByRole('dialog'):page.locator('[data-game-board-actions]');
  await scope.getByRole('tab',{name:'弃牌换币',exact:true}).click();stable(before,await geometry(page));
  await page.evaluate(()=>(window as unknown as {__swHold:boolean}).__swHold=true);
  await scope.getByRole('button',{name:/确认弃牌/}).click();stable(before,await geometry(page));
  await page.evaluate(()=>{const w=window as unknown as {__swSocket:WebSocket;__swCommand:{commandID:string};__swHold:boolean};w.__swHold=false;w.__swSocket.onmessage?.(new MessageEvent('message',{data:JSON.stringify({schemaVersion:2,type:'COMMAND_RESULT',roomID:'PREVIEW-SEVENWONDERS',matchID:'preview-sevenwonders-r1',seq:99,commandID:w.__swCommand.commandID,accepted:false,message:'布局测试未提交到真实房间'})}))});
  await emit(page,`age-${age}-after`);stable(before,await geometry(page));
  if([320,390,1440].includes(width))await page.screenshot({path:`../.artifacts/sevenwonders/ui-fixes/age-${age}-${width}.png`});
 }
});
test('city gallery, all wonder pictures, timer position and forced phases',async({page})=>{
 await open(page,390,844);await emit(page,'age-3');
 await expect(page.locator('[data-game-match-topbar] [data-game-turn-countdown]').first()).toBeVisible();await expect(page.locator('.sw-task [data-game-turn-countdown]')).toHaveCount(0);
 await page.locator('.sw-player-strip>button').first().click();await expect(page.getByRole('dialog')).toBeVisible();await expect(page.locator('.sw-city-panel')).toBeVisible();
 const spacing=await page.locator('.sw-city-panel').evaluate(n=>parseFloat(getComputedStyle(n).gap));expect(spacing).toBeGreaterThanOrEqual(20);
 await page.screenshot({path:'../.artifacts/sevenwonders/ui-fixes/city-390.png'});await page.getByRole('button',{name:'关闭面板',exact:true}).click();
 const before=await geometry(page);
 for(const key of ['choose_progress','resolve_wonder','choose_starter']){await page.evaluate(view=>(window as unknown as {__swEmit:(v:unknown)=>void}).__swEmit(view),fixture[key]);stable(before,await geometry(page));await expect(page.locator('[data-game-primary-action] button')).toBeVisible()}
});
