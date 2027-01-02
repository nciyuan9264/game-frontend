import {expect,test,type Page,type WebSocketRoute} from '@playwright/test';
import {readFileSync,writeFileSync} from 'node:fs';
import type {SixNimmtRoomView} from '../src/api/generated/game-platform';
import {installCompositionGame,type CompositionSnapshot} from './helpers/game-composition';
const states=JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-states.json',import.meta.url),'utf8')).sixnimmt as {key:string;view:CompositionSnapshot}[];
test.describe.configure({mode:'parallel'});
function initial(count=4){const value=structuredClone(states.find(x=>x.key==='selecting')!.view);value.seq=1;const data=value.view.sixnimmt as unknown as SixNimmtRoomView;
 for(const key of ['schemaVersion','type','roomID','matchID','seq'])delete (data as unknown as Record<string,unknown>)[key];
 const ids=[data.playerId,...data.roomData.playerOrder.filter(id=>id!==data.playerId)].slice(0,count);data.roomData.playerOrder=ids;data.roomData.players=Object.fromEntries(ids.map(id=>[id,data.roomData.players[id]]));data.playerData=Object.fromEntries(ids.map(id=>[id,{roundPenalty:0,totalPenalty:0,handCount:9,takenCount:0,locked:false}]));
 data.roomData.roundNo=1;data.roomData.turnNo=2;data.roomData.lockedPlayerIDs=[];data.roomData.activityLog=[];data.roomData.lastResolution=undefined;data.roomData.pendingChoice=undefined;data.roomData.turnDeadline=new Date(Date.now()+120000).toISOString();
 data.roomData.rows=[{index:0,cards:[24,25,26,28,30],bullheads:8},{index:1,cards:[34,41,46],bullheads:3},{index:2,cards:[85,86],bullheads:3},{index:3,cards:[102,103],bullheads:2}];data.privateData={hand:[7,15,20,36,38,42,65,72,104],legalCards:[7,15,20,36,38,42,65,72,104]};return value;
}
async function open(page:Page,preference:'b'|undefined,value=initial()){
 if(preference)await page.addInitScript(value=>localStorage.setItem('gamebus.sixnimmt.play-style',value),preference);const game=await installCompositionGame(page,'sixnimmt',{playSnapshot:value});game.startPlay();let socket:WebSocketRoute|undefined;const commands:{type:string;commandID:string;payload:Record<string,unknown>}[]=[];
 await page.routeWebSocket('**/ws?**',channel=>{socket=channel;channel.send(JSON.stringify(value));channel.onMessage(message=>commands.push(JSON.parse(String(message))));});await page.goto('/game/sixnimmt/match?roomID='+game.roomID);const phase=(value.view.sixnimmt as unknown as SixNimmtRoomView).roomData.gameStatus;await expect(phase==='end'?page.locator('.sn-final-results'):page.getByTestId(phase==='roundEnd'?'sixnimmt-round-summary':'sixnimmt-play')).toBeVisible();await page.evaluate(()=>document.fonts.ready);
 return{commands,publish:(frame:CompositionSnapshot)=>socket!.send(JSON.stringify(frame)),ack:(command:typeof commands[number],accepted=true)=>socket!.send(JSON.stringify({schemaVersion:2,type:'COMMAND_RESULT',roomID:value.roomID,matchID:value.matchID,seq:value.seq+1,commandID:command.commandID,accepted,message:accepted?'':'这次操作未完成，请重试'}))};
}
const geometry=(page:Page)=>page.evaluate(()=>Object.fromEntries(['[data-game-match-topbar-row]','.sn-table','.sn-hand-panel','[data-game-match-actions]','.sn-action-panel [data-game-primary-action]','[data-game-match-actions] > .sn-mobile-dock > button'].flatMap(selector=>{const e=document.querySelector(selector);if(!e)return[];const r=e.getBoundingClientRect();return[[selector,{x:r.x,y:r.y,width:r.width,height:r.height}]];})));
async function consistentSectionGaps(page:Page){const gaps=await page.evaluate(()=>{const root=document.querySelector('.sn-play-match')!,rect=(selector:string)=>document.querySelector(selector)!.getBoundingClientRect();return{expected:parseFloat(getComputedStyle(root).getPropertyValue('--game-match-control-gap')),expectedHand:parseFloat(getComputedStyle(document.querySelector('.sn-hand-panel')!).rowGap),board:rect('.sn-table').top-rect('.sn-board-band').bottom,hand:rect('.sn-hand-rail').top-rect('.sn-hand-panel>header').bottom};});expect(Math.abs(gaps.board-gaps.expected),'public queue to table').toBeLessThanOrEqual(1);expect(Math.abs(gaps.hand-gaps.expectedHand),'hand toolbar to cards').toBeLessThanOrEqual(1);}
async function readableCardNumbers(page:Page){
 const samples=await page.locator('.sn-number-three-digits .sn-card-number').evaluateAll(nodes=>nodes.map(node=>{const number=node.getBoundingClientRect(),card=node.closest('.sn-number-card')!.getBoundingClientRect();return{text:node.textContent,left:number.left-card.left,right:card.right-number.right};}));
 expect(samples.length).toBeGreaterThan(0);for(const sample of samples){expect(sample.left,sample.text+' left').toBeGreaterThanOrEqual(1);expect(sample.right,sample.text+' right').toBeGreaterThanOrEqual(1);}
}
async function readableContrast(page:Page,selector:string,ancestor:string,minimum:number){
 const contrast=await page.locator(selector).evaluateAll((nodes,ancestor)=>{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const context=canvas.getContext('2d')!;
  const luminance=(color:string)=>{context.fillStyle=color;context.fillRect(0,0,1,1);const rgb=Array.from(context.getImageData(0,0,1,1).data).slice(0,3).map(channel=>{const value=channel/255;return value<=.04045?value/12.92:((value+.055)/1.055)**2.4;});return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;};
  return nodes.map(node=>{const foreground=luminance(getComputedStyle(node).color),background=luminance(getComputedStyle(node.closest(ancestor)!).backgroundColor);return(Math.max(foreground,background)+.05)/(Math.min(foreground,background)+.05);});
 },ancestor);
 expect(contrast.length).toBeGreaterThan(0);for(const value of contrast)expect(value).toBeGreaterThanOrEqual(minimum);return contrast;
}
async function readableRowCosts(page:Page){expect(await readableContrast(page,'.sn-row-cost b,.sn-row-id b','.sn-table-row',4.5)).toHaveLength(8);}
async function readablePlayerMarks(page:Page){await readableContrast(page,'.sn-players-bar .sn-avatar b,.sn-players-bar .sn-avatar svg','.sn-avatar',3);await readableContrast(page,'.sn-hand-panel nav>button>span','button',4.5);}
async function stable(page:Page,before:Awaited<ReturnType<typeof geometry>>){const after=await geometry(page);for(const [selector,rect]of Object.entries(after))for(const key of ['x','y','width','height']as const)expect(Math.abs(rect[key]-before[selector][key]),selector+'.'+key).toBeLessThanOrEqual(1);}
function resolved(value:CompositionSnapshot,card:number){const next=structuredClone(value);next.seq++;const d=next.view.sixnimmt as unknown as SixNimmtRoomView,ids=d.roomData.playerOrder,low=card===7;
 const selections=[{playerID:ids[0],card},{playerID:ids[1],card:44},{playerID:ids[2],card:87},{playerID:ids[3],card:101}].sort((a,b)=>a.card-b.card);const placements=low?[{playerID:ids[0],card:7,rowIndex:3,kind:'low',collectedCards:[102,103],penalty:2},{playerID:ids[1],card:44,rowIndex:0,kind:'sixth',collectedCards:[24,25,26,28,30],penalty:8}]:card===36?[{playerID:ids[0],card:36,rowIndex:0,kind:'sixth',collectedCards:[24,25,26,28,30],penalty:8},{playerID:ids[1],card:44,rowIndex:0,kind:'place',collectedCards:[],penalty:0}]:[{playerID:ids[1],card:44,rowIndex:0,kind:'sixth',collectedCards:[24,25,26,28,30],penalty:8},{playerID:ids[0],card:65,rowIndex:1,kind:'place',collectedCards:[],penalty:0}];
 placements.push({playerID:ids[2],card:87,rowIndex:2,kind:'place',collectedCards:[],penalty:0},{playerID:ids[3],card:101,rowIndex:2,kind:'place',collectedCards:[],penalty:0});
 const rows=structuredClone(d.roomData.rows);for(const p of placements){rows[p.rowIndex].cards=p.kind==='place'?[...rows[p.rowIndex].cards,p.card]:[p.card];rows[p.rowIndex].bullheads=rows[p.rowIndex].cards.reduce((n,c)=>n+(c===55?7:c%11===0?5:c%10===0?3:c%5===0?2:1),0);d.playerData[p.playerID].roundPenalty+=p.penalty;d.playerData[p.playerID].totalPenalty+=p.penalty;d.playerData[p.playerID].locked=false;}
 d.roomData.lastResolution={resolutionID:'r1-t2',roundNo:1,turnNo:2,rowsBefore:structuredClone(d.roomData.rows),selections,placements,rowsAfter:rows,complete:true};d.roomData.rows=rows;d.roomData.gameStatus='selecting';d.roomData.turnNo=3;d.roomData.pendingChoice=undefined;d.roomData.lockedPlayerIDs=[];d.privateData.hand=d.privateData.hand.filter(c=>c!==card);d.privateData.legalCards=[...d.privateData.hand];d.privateData.lockedCard=undefined;return next;
}

for (const [width, height, safeArea] of [
 [320, 568, 0], [320, 568, 34], [375, 667, 0], [390, 640, 0],
 [390, 641, 0], [390, 641, 34], [390, 760, 0], [390, 761, 0],
 [390, 844, 0], [767, 640, 0], [768, 568, 0], [1440, 568, 0], [2560, 1440, 0],
]) test(`Six Nimmt public queue keeps player names ${width}×${height} safe ${safeArea}`, async ({page}, info) => {
 await page.setViewportSize({width, height});
 const value = initial(10);
 const data = value.view.sixnimmt as unknown as SixNimmtRoomView;
 const publicData = states.find(state => state.key === 'revealing')!.view.view.sixnimmt as unknown as SixNimmtRoomView;
 data.roomData.lastResolution = structuredClone(publicData.roomData.lastResolution);
 const longName = '名字很长的同桌玩家';
 const ids = data.roomData.playerOrder;
 ids.forEach((id, index) => { data.roomData.players[id].displayName = ['N次元', '阿麦', '栗子'][index % 3]; });
 data.roomData.players[data.roomData.lastResolution!.selections.at(-1)!.playerID].displayName = longName;
 const channel = await open(page, undefined, value);
 if (safeArea) await page.addStyleTag({content: `[data-game-match-actions] > .sn-mobile-dock {padding-bottom:calc(var(--game-match-control-gap) + ${safeArea}px)!important;}`});
 const queue = page.locator('.sn-queue-cards');
 const padding = await page.evaluate(() => {
  const style = getComputedStyle(document.querySelector('.sn-queue-rail')!);
  return {top: parseFloat(style.paddingTop), left: parseFloat(style.paddingLeft), hand: parseFloat(getComputedStyle(document.querySelector('.sn-hand-cards')!).paddingTop)};
 });
 expect(padding.top).toBe(width < 768 ? 4 : 6);
 expect(padding.left).toBe(width < 768 ? 6 : 8);
 if (height <= 640 || safeArea) expect(padding.hand).toBe(4);
 await expect(page.locator('.sn-hand-panel h2')).toBeVisible();
 const history = await page.getByRole('button', {name: '查看出牌记录', exact: true}).boundingBox();
 expect(history!.width).toBe(44); expect(history!.height).toBe(44);
 await expect(queue.locator('[data-sn-queue-card]')).toHaveCount(10);
 const names = await queue.locator('small').evaluateAll(nodes => nodes.map(node => {
  const box = node.getBoundingClientRect(), card = node.parentElement!.getBoundingClientRect(), style = getComputedStyle(node);
  return {display: style.display, fontSize: parseFloat(style.fontSize), width: box.width, height: box.height, top: box.top - card.top, bottom: card.bottom - box.bottom};
 }));
 await info.attach('queue-names.json', {body: JSON.stringify(names), contentType: 'application/json'});
 for (const name of names) {
  expect(name.display).not.toBe('none');
  expect(name.fontSize).toBeGreaterThanOrEqual(12);
  expect(name.width).toBeGreaterThanOrEqual(24);
  expect(name.height).toBeGreaterThanOrEqual(14);
  expect(name.top).toBeGreaterThanOrEqual(0);
  expect(name.bottom).toBeGreaterThanOrEqual(0);
 }
 for (const row of await page.locator('.sn-table-row').all()) await expect(row).toBeInViewport({ratio: 1});
 await page.screenshot({path: info.outputPath('queue-player-names.png')});
 const before = await geometry(page);
 await page.getByRole('button', {name: '选择手牌 36', exact: true}).click();
 await stable(page, before);
 await page.getByRole('button', {name: '锁定 36', exact: true}).first().click();
 await expect.poll(() => channel.commands.length).toBe(1);
 await stable(page, before);
 channel.ack(channel.commands[0], false);
 await expect(page.getByRole('button', {name: '锁定 36', exact: true}).first()).toBeEnabled();
 const peer = structuredClone(value); peer.seq++;
 const peerData = peer.view.sixnimmt as unknown as SixNimmtRoomView;
 peerData.playerData[ids[1]].locked = true;
 channel.publish(peer);
 await expect(page.locator('[data-sn-player="' + ids[1] + '"]')).toContainText('已锁定');
 await stable(page, before);
 await queue.focus();
 for (let step = 0; step < 10; step++) await queue.press('ArrowRight');
 const last = queue.locator('[data-sn-queue-card]').last();
 await expect(last).toBeInViewport({ratio: 1});
 await expect(last).toHaveAttribute('title', new RegExp(longName));
 await stable(page, before);
 expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);
 expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
 await page.screenshot({path: info.outputPath('queue-long-name.png')});
});

for (const [width, height] of [[320, 568], [375, 667], [1440, 900]]) {
 for (const targetIndex of [0, 9]) test(`Six Nimmt collection follows hidden player ${targetIndex} at ${width}×${height}`, async ({page}, info) => {
  await page.setViewportSize({width, height});
  const value = initial(10), data = value.view.sixnimmt as unknown as SixNimmtRoomView;
  const targetID = data.roomData.playerOrder[targetIndex];
  const channel = await open(page, undefined, value), before = await geometry(page);
  const rail = page.locator('.sn-players-bar');
  await rail.evaluate((node, targetIndex) => { node.scrollLeft = targetIndex === 0 ? node.scrollWidth : 0; }, targetIndex);
  const target = page.locator('[data-sn-player="' + targetID + '"]');
  await expect(target).not.toBeInViewport();
  await page.evaluate(targetID => {
   const samples: {visible: boolean; x: number; y: number; expectedX: number; expectedY: number}[] = [];
   Object.assign(window, {snCollectionTargets: samples});
   const translate = CanvasRenderingContext2D.prototype.translate;
   CanvasRenderingContext2D.prototype.translate = function(x, y) {
    const play = document.querySelector('[data-testid="sixnimmt-play"]') as HTMLElement | null;
    if (this.canvas.classList.contains('sn-motion-canvas') && play?.dataset.snStage === 'collect') {
     const player = document.querySelector('[data-sn-player="' + targetID + '"]')!.getBoundingClientRect();
     const rail = document.querySelector('.sn-players-bar')!.getBoundingClientRect();
     const score = document.querySelector('[data-sn-score="' + targetID + '"]')!.getBoundingClientRect();
     const canvas = this.canvas.getBoundingClientRect();
     samples.push({visible: player.left >= rail.left - 1 && player.right <= rail.right + 1,
      x, y, expectedX: score.x + score.width / 2 - canvas.x, expectedY: score.y + score.height / 2 - canvas.y});
    }
    return translate.call(this, x, y);
   };
  }, targetID);
  const next = resolved(value, 36), result = next.view.sixnimmt as unknown as SixNimmtRoomView;
  result.roomData.lastResolution!.placements[0].playerID = targetID;
  result.roomData.lastResolution!.selections.find(selection => selection.card === 36)!.playerID = targetID;
  result.playerData[data.playerId].roundPenalty = result.playerData[data.playerId].totalPenalty = 0;
  result.playerData[targetID].roundPenalty = result.playerData[targetID].totalPenalty = 8;
  channel.publish(next);
  await expect(page.getByTestId('sixnimmt-play')).toHaveAttribute('data-sn-stage', 'collect');
  await expect(target).toBeInViewport({ratio: 1});
  await stable(page, before);
  await page.screenshot({path: info.outputPath('following-player.png')});
  await expect.poll(() => page.getByTestId('sixnimmt-play').getAttribute('data-sn-stage')).not.toBe('collect');
  const samples = await page.evaluate(() => (window as unknown as {snCollectionTargets: {visible: boolean; x: number; y: number; expectedX: number; expectedY: number}[]}).snCollectionTargets);
  expect(samples.length).toBeGreaterThan(10);
  expect(samples.every(sample => sample.visible)).toBe(true);
  const landing = samples.at(-1)!;
  expect(Math.abs(landing.x - landing.expectedX)).toBeLessThanOrEqual(1);
  expect(Math.abs(landing.y - landing.expectedY)).toBeLessThanOrEqual(1);
  await info.attach('collection-targets.json', {body: JSON.stringify(samples), contentType: 'application/json'});
  await page.getByRole('button', {name: '跳过入列动画', exact: true}).first().click();
  await expect(page.getByTestId('sixnimmt-play')).toHaveAttribute('data-sn-motion-active', 'false');
  await stable(page, before);
  expect(channel.commands).toHaveLength(0);
 });
}

for(const preference of [undefined,'b']as const){
 for(const [width,height]of [[320,568],[360,800],[390,640],[390,641],[390,760],[390,761],[390,844],[767,760],[768,568],[1440,568],[768,900],[1024,768],[1440,900],[2560,1440]])test('Six Nimmt '+(preference ?? 'default')+' bounded match '+width+'×'+height,async({page},info)=>{
  await page.setViewportSize({width,height});const value=initial(10),layout=value.view.sixnimmt as unknown as SixNimmtRoomView;layout.roomData.turnNo=1;layout.privateData.hand.push(55);layout.privateData.hand.sort((a,b)=>a-b);layout.privateData.legalCards=[...layout.privateData.hand];await open(page,preference,value);const before=await geometry(page);
  expect(before['[data-game-match-topbar-row]'].height).toBe(width<768?57:72);if(width<768)expect(before['[data-game-match-actions]'].height).toBe(height<=760?65:83);
  await expect(page.locator('.sn-table-row')).toHaveCount(4);for(const row of await page.locator('.sn-table-row').all())await expect(row).toBeInViewport({ratio:1});
  await expect.poll(()=>page.getByTestId('sixnimmt-play').evaluate(e=>e.scrollHeight-e.clientHeight)).toBeLessThanOrEqual(1);await expect(page.getByRole('button',{name:'选择手牌',exact:true}).first()).toBeInViewport({ratio:1});
  await consistentSectionGaps(page);await readableCardNumbers(page);await readablePlayerMarks(page);await page.getByRole('button',{name:'选择手牌 36',exact:true}).click();await stable(page,before);await expect(page.getByRole('button',{name:'切换对局风格',exact:true})).toHaveCount(0);expect(await page.locator('.sn-play-match').evaluate(node=>getComputedStyle(node).getPropertyValue('--sn-paper').trim())).toBe('#faf5e9');
  await expect(page.getByRole('button',{name:'选择手牌 36',exact:true})).toHaveAttribute('aria-pressed','true');await stable(page,before);await page.screenshot({path:info.outputPath('pasture-match.png')});
 });
 for(const [width,height]of [[320,568],[390,641],[390,844]])test('Six Nimmt '+(preference ?? 'default')+' safe area '+width+'×'+height,async({page},info)=>{
  await page.setViewportSize({width,height});const value=initial(10),layout=value.view.sixnimmt as unknown as SixNimmtRoomView;layout.roomData.turnNo=1;layout.privateData.hand.push(55);layout.privateData.legalCards=[...layout.privateData.hand];await open(page,preference,value);
  await page.addStyleTag({content:'[data-game-match-actions] > .sn-mobile-dock {padding-bottom:calc(var(--game-match-control-gap) + 34px)!important;}'});
  await expect.poll(()=>page.locator('[data-game-match-actions]').evaluate(node=>node.getBoundingClientRect().height)).toBe(height<=760?99:107);
  const before=await geometry(page);for(const row of await page.locator('.sn-table-row').all())await expect(row).toBeInViewport({ratio:1});await readableCardNumbers(page);await consistentSectionGaps(page);
  await page.getByRole('button',{name:'选择手牌 36',exact:true}).click();await stable(page,before);await expect(page.getByRole('button',{name:'切换对局风格',exact:true})).toHaveCount(0);expect(await page.locator('.sn-play-match').evaluate(node=>getComputedStyle(node).getPropertyValue('--sn-paper').trim())).toBe('#faf5e9');await stable(page,before);await expect(page.getByRole('button',{name:'锁定 36',exact:true}).first()).toBeInViewport({ratio:1});await page.screenshot({path:info.outputPath('safe-area.png')});
 });
 test('Six Nimmt '+(preference ?? 'default')+' lock privacy and peer updates',async({page})=>{
  await page.setViewportSize({width:390,height:844});const value=initial(),d=value.view.sixnimmt as unknown as SixNimmtRoomView,channel=await open(page,preference,value),before=await geometry(page);
  await page.getByRole('button',{name:'选择手牌 36',exact:true}).click();expect(channel.commands).toHaveLength(0);await page.getByRole('button',{name:'锁定 36',exact:true}).click();await expect.poll(()=>channel.commands.length).toBe(1);
  const peer=structuredClone(value);peer.seq++;const p=peer.view.sixnimmt as unknown as SixNimmtRoomView;p.playerData[d.roomData.playerOrder[1]].locked=true;p.roomData.lockedPlayerIDs=[d.roomData.playerOrder[1]];channel.publish(peer);
  await expect(page.getByRole('button',{name:'锁定 36',exact:true})).toBeDisabled();await expect(page.locator('.sn-queue-cards')).toHaveCount(0);await stable(page,before);
  const locked=structuredClone(peer);locked.seq++;const l=locked.view.sixnimmt as unknown as SixNimmtRoomView;l.privateData.lockedCard=36;l.playerData[d.playerId].locked=true;l.roomData.lockedPlayerIDs.push(d.playerId);channel.publish(locked);channel.ack(channel.commands[0]);
  await expect(page.getByRole('button',{name:'撤回选择',exact:true})).toBeEnabled();await page.getByRole('button',{name:'撤回选择',exact:true}).click();await expect.poll(()=>channel.commands.length).toBe(2);channel.ack(channel.commands[1],false);await expect(page.locator('.sn-game-toast')).toContainText('操作未完成');await expect(page.getByRole('button',{name:'撤回选择',exact:true})).toBeEnabled();await stable(page,before);
 });
 for(const card of [36,65])test('Six Nimmt '+(preference ?? 'default')+' confirmed particle sequence '+card,async({page},info)=>{
  await page.setViewportSize({width:390,height:844});const value=initial(),channel=await open(page,preference,value),before=await geometry(page);const frames:unknown[]=[];await page.evaluate(()=>{const samples:unknown[]=[],scenes:unknown[]=[],events:unknown[]=[],order:string[]=[],durations:number[]=[];let flightStart:number|undefined;Object.assign(window,{snFrameSamples:samples,snCaptureFrames:true,snFlightOrder:order,snFlightDurations:durations,snSceneSamples:scenes,snStageEvents:events});const play=document.querySelector('[data-testid="sixnimmt-play"]')!;const displayedScores=()=>Object.fromEntries([...document.querySelectorAll('[data-sn-score]')].map(node=>[node.getAttribute('data-sn-score')!,Number(node.textContent)]));new MutationObserver(()=>{events.push({time:performance.now(),stage:play.getAttribute('data-sn-stage'),card:Number(play.getAttribute('data-sn-placement-card')),rows:[...document.querySelectorAll('[data-sn-row]')].map(row=>[...row.querySelectorAll('[data-sn-table-card]')].map(slot=>Number(slot.getAttribute('data-sn-table-card'))).filter(Boolean)),scores:displayedScores()});}).observe(play,{attributes:true,attributeFilter:['data-sn-stage','data-sn-placement-card']});new MutationObserver(()=>{const card=play.getAttribute('data-sn-active-card');if(card&&order.at(-1)!==card){order.push(card);flightStart=performance.now();}else if(!card&&flightStart!=null){durations.push(performance.now()-flightStart);flightStart=undefined;}}).observe(play,{attributes:true,attributeFilter:['data-sn-active-card']});const tick=()=>{samples.push(Object.fromEntries(['[data-game-match-topbar-row]','.sn-table','.sn-hand-panel','[data-game-match-actions]','[data-game-match-actions] > .sn-mobile-dock > button'].map(selector=>{const r=document.querySelector(selector)!.getBoundingClientRect();return[selector,{x:r.x,y:r.y,width:r.width,height:r.height}];})));scenes.push({time:performance.now(),stage:play.getAttribute('data-sn-stage'),card:Number(play.getAttribute('data-sn-placement-card')),rows:[...document.querySelectorAll('[data-sn-row]')].map(row=>[...row.querySelectorAll('[data-sn-table-card]')].map(slot=>Number(slot.getAttribute('data-sn-table-card'))).filter(Boolean)),scores:displayedScores()});const canvas=document.querySelector<HTMLCanvasElement>('.sn-motion-canvas'),capture=window as unknown as {snParticlePixels?:number};if(!capture.snParticlePixels&&canvas&&canvas.width&&canvas.height&&Number(canvas.dataset.particles)>0){const pixels=canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height).data;let visible=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i])visible++;if(visible>10)capture.snParticlePixels=visible;}if((window as unknown as {snCaptureFrames:boolean}).snCaptureFrames)requestAnimationFrame(tick);};requestAnimationFrame(tick);});
  const end=resolved(value,card),reveal=structuredClone(end);reveal.seq=value.seq+1;const r=reveal.view.sixnimmt as unknown as SixNimmtRoomView;r.roomData.gameStatus='revealing';r.roomData.turnNo=2;r.roomData.rows=structuredClone((value.view.sixnimmt as unknown as SixNimmtRoomView).roomData.rows);r.roomData.lastResolution!.placements=[];r.roomData.lastResolution!.complete=false;r.roomData.revealDeadline=new Date(Date.now()+2000).toISOString();channel.publish(reveal);await expect(page.locator('.sn-queue-cards')).toBeVisible();await expect(page.getByRole('dialog',{name:'所有人的牌，公开了。'})).toHaveCount(0);await expect(page.locator('.sn-reveal-queue>span')).toHaveText('亮牌');
  expect(await page.locator('[data-sn-queue-card]').evaluateAll(nodes=>nodes.map(node=>Number(node.getAttribute('data-sn-queue-card'))))).toEqual(r.roomData.lastResolution!.selections.map(selection=>selection.card));for(const selection of r.roomData.lastResolution!.selections)await expect(page.locator('[data-sn-player="'+selection.playerID+'"]')).toContainText('出牌 '+selection.card);await stable(page,before);await page.screenshot({path:info.outputPath('inline-reveal.png')});end.seq=reveal.seq+1;channel.publish(end);
  await expect(page.getByRole('dialog',{name:'所有人的牌，公开了。'})).toHaveCount(0);await expect.poll(()=>page.locator('.sn-motion-canvas').getAttribute('data-flights')).not.toBe('0');await expect.poll(()=>page.locator('.sn-motion-canvas').getAttribute('data-particles')).not.toBe('0');
  const scores=(end.view.sixnimmt as unknown as SixNimmtRoomView).playerData;for(let i=0;i<5;i++){await stable(page,before);frames.push(await geometry(page));await page.waitForTimeout(180);}
  await expect(page.getByTestId('sixnimmt-play')).toHaveAttribute('data-sn-motion-active','false');await expect.poll(()=>page.evaluate(()=>(window as unknown as {snParticlePixels?:number}).snParticlePixels||0)).toBeGreaterThan(10);expect(await page.evaluate(()=>(window as unknown as {snFlightOrder:string[]}).snFlightOrder)).toEqual((end.view.sixnimmt as unknown as SixNimmtRoomView).roomData.lastResolution!.placements.map(p=>String(p.card)));const durations=await page.evaluate(()=>(window as unknown as {snFlightDurations:number[]}).snFlightDurations);expect(durations).toHaveLength(r.roomData.lastResolution!.selections.length);for(const duration of durations)expect(duration).toBeGreaterThanOrEqual(1000);const scenes=await page.evaluate(()=>(window as unknown as {snSceneSamples:{time:number;stage:string;card:number;rows:number[][];scores:Record<string,number>}[]}).snSceneSamples),events=await page.evaluate(()=>(window as unknown as {snStageEvents:{time:number;stage:string;card:number;rows:number[][];scores:Record<string,number>}[]}).snStageEvents),first=(end.view.sixnimmt as unknown as SixNimmtRoomView).roomData.lastResolution!.placements[0].card,firstPlayer=(end.view.sixnimmt as unknown as SixNimmtRoomView).roomData.lastResolution!.placements[0].playerID;
  for(const stage of ['collect','flight','land']){const selected=events.filter(sample=>sample.card===first&&sample.stage===stage);expect(selected.length,stage).toBeGreaterThan(0);for(const sample of [...selected,...scenes.filter(sample=>sample.card===first&&sample.stage===stage)]){expect(sample.rows[0],stage).toEqual(stage==='collect'?[24,25,26,28,30]:stage==='flight'?[]:[first]);expect(sample.rows[2],stage+' future cards').toEqual([85,86]);expect(sample.scores[firstPlayer],stage+' score synchronization').toBe(stage==='land'?8:0);}const index=events.indexOf(selected[0]);expect(events[index+1],stage+' completion').toBeDefined();if(stage==='collect')expect(events[index+1].time-selected[0].time).toBeGreaterThanOrEqual(1000);if(stage==='land')expect(events[index+1].time-selected[0].time).toBeGreaterThanOrEqual(200);}
  const stateBeforeReplay=await page.evaluate(()=>({rows:[...document.querySelectorAll('[data-sn-table-card]')].map(e=>e.getAttribute('data-sn-table-card')),scores:[...document.querySelectorAll('[data-sn-score]')].map(e=>e.textContent),hand:[...document.querySelectorAll('[data-sn-hand-card]')].map(e=>e.getAttribute('data-sn-hand-card'))}));await page.screenshot({path:info.outputPath('confirmed-result.png')});
  await page.getByRole('button',{name:'查看出牌记录',exact:true}).click();await page.getByRole('button',{name:'回放上一轮入列',exact:true}).click();await expect.poll(()=>page.locator('.sn-motion-canvas').getAttribute('data-flights')).not.toBe('0');await expect(page.getByTestId('sixnimmt-play')).toHaveAttribute('data-sn-motion-active','false');expect(channel.commands).toHaveLength(0);await stable(page,before);const stateAfterReplay=await page.evaluate(()=>({rows:[...document.querySelectorAll('[data-sn-table-card]')].map(e=>e.getAttribute('data-sn-table-card')),scores:[...document.querySelectorAll('[data-sn-score]')].map(e=>e.textContent),hand:[...document.querySelectorAll('[data-sn-hand-card]')].map(e=>e.getAttribute('data-sn-hand-card'))}));expect(stateAfterReplay).toEqual(stateBeforeReplay);const samples=await page.evaluate(()=>{Object.assign(window,{snCaptureFrames:false});return(window as unknown as {snFrameSamples:Record<string,{x:number;y:number;width:number;height:number}>[]}).snFrameSamples;});const maxDeltas:Record<string,number>={};for(const sample of samples)for(const [selector,rect]of Object.entries(sample))for(const key of ['x','y','width','height']as const){const id=selector+'.'+key;maxDeltas[id]=Math.max(maxDeltas[id]||0,Math.abs(rect[key]-before[selector][key]));}for(const [id,delta]of Object.entries(maxDeltas))expect(delta,id).toBeLessThanOrEqual(1);writeFileSync(info.outputPath('frames.json'),JSON.stringify({before,frames,samples,scores,stateAfterReplay,particlePixels:await page.evaluate(()=>(window as unknown as {snParticlePixels:number}).snParticlePixels),flightDurations:durations,scenes,events,maxDeltas}));
 });
 test('Six Nimmt '+(preference ?? 'default')+' human low card selects the exact server row cost',async({page})=>{
  await page.setViewportSize({width:320,height:568});const value=initial(),channel=await open(page,preference,value),before=await geometry(page),choice=resolved(value,7);choice.seq=2;const c=choice.view.sixnimmt as unknown as SixNimmtRoomView;c.roomData.gameStatus='chooseRow';c.roomData.turnNo=2;c.roomData.pendingChoice={playerID:c.playerId,card:7,rowPenalties:[8,3,3,2]};c.roomData.rows=structuredClone((value.view.sixnimmt as unknown as SixNimmtRoomView).roomData.rows);c.roomData.lastResolution!.placements=[];c.roomData.lastResolution!.complete=false;channel.publish(choice);
  await expect(page.locator('.sn-motion-canvas')).toHaveAttribute('data-flights','0');for(const row of await page.locator('.sn-table-row').all())await expect(row).toBeInViewport({ratio:1});await readableRowCosts(page);await page.getByRole('button',{name:'收取 D 行，2 牛头',exact:true}).click();await readableRowCosts(page);await expect(page.getByRole('button',{name:'确认 D 行',exact:true})).toBeEnabled();await stable(page,before);
  await page.getByRole('button',{name:'确认 D 行',exact:true}).click();await expect.poll(()=>channel.commands.length).toBe(1);expect(channel.commands[0].payload).toMatchObject({sixnimmt:{chooseRow:{rowIndex:3}}});const end=resolved(value,7);end.seq=3;channel.publish(end);channel.ack(channel.commands[0]);await expect(page.locator('.sn-motion-notice')).toContainText('+2');await stable(page,before);
 });
 test('Six Nimmt '+(preference ?? 'default')+' reduced motion preserves final outcomes without particles',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:390,height:844});const value=initial(),channel=await open(page,preference,value),before=await geometry(page),end=resolved(value,36);channel.publish(end);await expect(page.locator('.sn-table-row').first()).toContainText('36');await expect(page.locator('.sn-motion-canvas')).toHaveAttribute('data-flights','0');await expect(page.locator('.sn-motion-canvas')).toHaveAttribute('data-particles','0');await stable(page,before);
 });
}
for(const preference of [undefined,'b']as const)test('Six Nimmt '+(preference ?? 'default')+' final-match feedback is skippable and leaves result behavior intact',async({page})=>{
 await page.setViewportSize({width:390,height:844});const value=initial(),start=value.view.sixnimmt as unknown as SixNimmtRoomView;start.roomData.turnNo=10;const channel=await open(page,preference,value);
 const reveal=resolved(value,36),r=reveal.view.sixnimmt as unknown as SixNimmtRoomView;r.roomData.turnNo=10;r.roomData.gameStatus='revealing';r.roomData.lastResolution!.turnNo=10;r.roomData.lastResolution!.placements=[];r.roomData.lastResolution!.complete=false;r.roomData.rows=structuredClone(start.roomData.rows);r.roomData.revealDeadline=new Date(Date.now()+2000).toISOString();channel.publish(reveal);await expect(page.locator('.sn-queue-cards')).toBeVisible();await expect(page.getByRole('dialog',{name:'所有人的牌，公开了。'})).toHaveCount(0);
 const end=resolved(value,36);end.seq=reveal.seq+1;const d=end.view.sixnimmt as unknown as SixNimmtRoomView;d.roomData.turnNo=10;d.roomData.gameStatus='end';d.roomData.lastResolution!.turnNo=10;d.roomData.roundResult={roundNo:1,roundPenalties:Object.fromEntries(d.roomData.playerOrder.map(id=>[id,d.playerData[id].roundPenalty])),totalPenalties:Object.fromEntries(d.roomData.playerOrder.map(id=>[id,d.playerData[id].totalPenalty])),thresholdReached:false};channel.publish(end);
 await expect(page.locator('.sn-motion-canvas')).toBeVisible();await expect.poll(()=>page.locator('.sn-motion-canvas').getAttribute('data-flights')).not.toBe('0');await page.getByRole('button',{name:'返回结算',exact:true}).click();await expect(page.locator('.sn-results')).toBeVisible();await expect(page.locator('.sn-play-match')).toHaveCount(0);expect(channel.commands).toHaveLength(0);
});

for(const [width,height,owner]of [[320,568,true],[390,844,true],[700,760,true],[768,568,true],[900,760,true],[1440,900,true],[320,568,false],[390,844,false]]as const)test('Six Nimmt final score identity '+width+'×'+height+' '+(owner?'owner':'peer'),async({page},info)=>{
 await page.setViewportSize({width,height});const value=structuredClone(states.find(state=>state.key==='end')!.view),data=value.view.sixnimmt as unknown as SixNimmtRoomView;
 for(const key of ['schemaVersion','type','roomID','matchID','seq'])delete(data as unknown as Record<string,unknown>)[key];value.seq=1;
 const longName='名字很长也需要清楚展示的同桌玩家';data.roomData.players[data.roomData.playerOrder[1]].displayName=longName;
 const last=data.roomData.playerOrder.at(-1)!;data.result!.totalPenalties[last]=126;data.playerData[last].totalPenalty=126;
 data.result!.finalRanks=Object.fromEntries(data.roomData.playerOrder.map(id=>[id,1+data.roomData.playerOrder.filter(other=>data.result!.totalPenalties[other]<data.result!.totalPenalties[id]).length]));
 if(!owner)data.ownerID=data.roomData.playerOrder.find(id=>id!==data.playerId)!;
 const channel=await open(page,undefined,value),final=page.locator('.sn-final-results');await expect(final.getByRole('table',{name:'最终计分表'})).toBeVisible();await expect(final.locator('.sn-round-score-row')).toHaveCount(10);
 const measure=()=>final.evaluate(node=>{const rect=(element:Element)=>{const box=element.getBoundingClientRect();return{x:box.x,y:box.y,width:box.width,height:box.height,right:box.right,bottom:box.bottom};};const action=node.querySelector('[data-game-final-result-actions]')!,table=node.querySelector('.sn-score-table')!,heading=table.querySelector('.sn-round-score-head')!;return{pageOverflow:{x:document.documentElement.scrollWidth-innerWidth,y:document.documentElement.scrollHeight-innerHeight},action:rect(action),scrollOwner:node.querySelector('[data-game-scroll-region]')?.getAttribute('data-game-scroll-region'),columns:[...heading.children].map(rect),rows:[...table.querySelectorAll('.sn-round-score-row')].map(row=>({avatar:rect(row.querySelector('[data-game-avatar]')!),name:rect(row.querySelector('.sn-score-name')!),identity:rect(row.querySelector('.sn-score-identity')!),round:rect(row.querySelector('.sn-round-penalty')!),total:rect(row.querySelector('.sn-round-total')!),nameOverflow:row.querySelector('.sn-score-name')!.scrollWidth-row.querySelector('.sn-score-name')!.clientWidth}))};});
 const before=await measure();expect(before.pageOverflow.x).toBeLessThanOrEqual(1);expect(before.pageOverflow.y).toBeLessThanOrEqual(1);expect(before.scrollOwner).toBe('final-result-body');
 for(const row of before.rows){expect(row.avatar.width).toBe(32);expect(row.avatar.height).toBe(32);expect(Math.abs(row.name.x-row.avatar.right-8)).toBeLessThanOrEqual(1);expect(row.name.width).toBeGreaterThan(20);expect(row.nameOverflow).toBeLessThanOrEqual(1);expect(row.identity.right+8-row.round.x).toBeLessThanOrEqual(1);expect(Math.abs(row.round.right-before.columns[1].right)).toBeLessThanOrEqual(1);expect(Math.abs(row.total.right-before.columns[2].right)).toBeLessThanOrEqual(1);}
 await expect(final.locator('.sn-round-player b[title="'+longName+'"]')).toHaveText(longName);await expect(final.locator('.sn-round-total').filter({hasText:'126'})).toHaveCount(1);for(const button of await final.locator('[data-game-final-result-actions]').getByRole('button').all())await expect(button).toBeInViewport({ratio:1});
 await final.locator('.sn-round-score-row').last().scrollIntoViewIfNeeded();const after=await measure();for(const key of ['x','y','width','height']as const)expect(Math.abs(after.action[key]-before.action[key])).toBeLessThanOrEqual(1);for(const button of await final.locator('[data-game-final-result-actions]').getByRole('button').all())await expect(button).toBeInViewport({ratio:1});expect(channel.commands).toHaveLength(0);
 await page.screenshot({path:info.outputPath('final-scoreboard.png')});writeFileSync(info.outputPath('final-score-geometry.json'),JSON.stringify({width,height,owner,before,after}));
});
for(const preference of [undefined,'b']as const)test('Six Nimmt '+(preference ?? 'default')+' information remains open across peer and phase updates',async({page})=>{
 await page.setViewportSize({width:390,height:844});const value=initial(),channel=await open(page,preference,value);await page.getByRole('button',{name:'打开记分板',exact:true}).click();const dialog=page.getByRole('dialog',{name:'记分板 · 牛头越少越好'});await expect(dialog).toBeVisible();
 const next=structuredClone(value);next.seq++;const d=next.view.sixnimmt as unknown as SixNimmtRoomView;d.playerData[d.roomData.playerOrder[1]].locked=true;d.roomData.lockedPlayerIDs=[d.roomData.playerOrder[1]];channel.publish(next);await expect(dialog).toBeVisible();
 const reveal=resolved(value,36);reveal.seq=next.seq+1;const revealed=reveal.view.sixnimmt as unknown as SixNimmtRoomView;revealed.roomData.gameStatus='revealing';revealed.roomData.turnNo=2;revealed.roomData.lastResolution!.placements=[];revealed.roomData.lastResolution!.complete=false;channel.publish(reveal);await expect(dialog).toBeVisible();await expect(page.getByRole('dialog',{name:'所有人的牌，公开了。'})).toHaveCount(0);
 const pending=structuredClone(reveal);pending.seq++;const p=pending.view.sixnimmt as unknown as SixNimmtRoomView;p.roomData.gameStatus='chooseRow';p.roomData.pendingChoice={playerID:p.roomData.playerOrder[1],card:7,rowPenalties:[8,3,3,2]};channel.publish(pending);await expect(dialog).toBeVisible();await dialog.getByRole('button',{name:'关闭面板',exact:true}).click();await expect(dialog).toHaveCount(0);expect(channel.commands).toHaveLength(0);
});

for(const preference of [undefined,'b']as const)test('Six Nimmt '+(preference ?? 'default')+' round summary opens immediately and new round replaces it',async({page})=>{
 await page.setViewportSize({width:390,height:844});const value=initial(),d=value.view.sixnimmt as unknown as SixNimmtRoomView;d.roomData.turnNo=10;d.privateData.hand=[36];d.privateData.legalCards=[36];const channel=await open(page,preference,value),before=await geometry(page);
 const end=resolved(value,36),e=end.view.sixnimmt as unknown as SixNimmtRoomView;e.roomData.turnNo=10;e.roomData.gameStatus='roundEnd';e.roomData.lastResolution!.turnNo=10;e.roomData.roundResult={roundNo:1,roundPenalties:Object.fromEntries(e.roomData.playerOrder.map(id=>[id,e.playerData[id].roundPenalty])),totalPenalties:Object.fromEntries(e.roomData.playerOrder.map(id=>[id,e.playerData[id].totalPenalty])),thresholdReached:false};channel.publish(end);
 await expect(page.getByTestId('sixnimmt-round-summary')).toBeVisible();await expect(page.locator('.sn-motion-canvas')).toHaveCount(0);const next=structuredClone(end);next.seq++;const n=next.view.sixnimmt as unknown as SixNimmtRoomView;n.roomData.roundNo=2;n.roomData.turnNo=1;n.roomData.gameStatus='selecting';n.roomData.lastResolution=undefined;n.roomData.roundResult=undefined;n.roomData.rows=structuredClone(d.roomData.rows);n.privateData.hand=[7,15,20,36,38,42,55,65,72,104];n.privateData.legalCards=[...n.privateData.hand];for(const player of Object.values(n.playerData)){player.roundPenalty=0;player.handCount=10;player.locked=false;}channel.publish(next);
 await expect(page.getByTestId('sixnimmt-play')).toHaveAttribute('data-sn-motion-active','false');await expect(page.locator('.sn-motion-canvas')).toHaveAttribute('data-flights','0');await expect(page.locator('.sn-motion-canvas')).toHaveAttribute('data-particles','0');await expect(page.getByRole('button',{name:'选择手牌 36',exact:true})).toBeEnabled();await page.getByRole('button',{name:'选择手牌 36',exact:true}).click();await expect(page.getByRole('button',{name:'锁定 36',exact:true}).first()).toBeEnabled();await expect(page.locator('.sn-reveal-queue')).toContainText('待亮牌');await stable(page,before);expect(channel.commands).toHaveLength(0);
});

for(const preference of [undefined,'b']as const)test('Six Nimmt '+(preference ?? 'default')+' skip collection restores authoritative rows without a command',async({page})=>{
 await page.setViewportSize({width:390,height:844});const value=initial(),channel=await open(page,preference,value),before=await geometry(page);channel.publish(resolved(value,36));await expect(page.getByTestId('sixnimmt-play')).toHaveAttribute('data-sn-stage','collect');await expect(page.locator('.sn-table-row').first()).toContainText('24');await page.getByRole('button',{name:'跳过入列动画',exact:true}).click();await expect(page.getByTestId('sixnimmt-play')).toHaveAttribute('data-sn-motion-active','false');await expect(page.locator('.sn-table-row').first()).toContainText('36');await expect(page.locator('.sn-table-row').first()).not.toContainText('24');await expect(page.locator('.sn-motion-canvas')).toHaveAttribute('data-flights','0');await expect(page.getByRole('button',{name:'选择手牌 65',exact:true})).toBeEnabled();await stable(page,before);expect(channel.commands).toHaveLength(0);
});

for(const preference of [undefined,'b']as const)for(const [width,height]of [[320,568],[390,844],[1440,900]])for(const panel of ['scores','rules']as const)test('Six Nimmt '+(preference ?? 'default')+' '+panel+' dialog has consistent section gaps '+width+'×'+height,async({page},info)=>{
 await page.setViewportSize({width,height});await open(page,preference);await page.getByRole('button',{name:panel==='scores'?'打开记分板':'玩法速查',exact:true}).first().click();const dialog=page.getByRole('dialog');await expect(dialog).toHaveAttribute('data-game-dialog-content-layout','stack');await dialog.locator('.sn-note').scrollIntoViewIfNeeded();
 const boxes=await dialog.evaluate(node=>{const rect=(selector:string)=>node.querySelector(selector)!.getBoundingClientRect(),note=rect('.sn-note'),previous=rect(node.querySelector('.sn-score-dialog')?'.sn-score-dialog':'.sn-point-legend'),legend=node.querySelector('.sn-point-legend');return{gap:note.top-previous.bottom,expected:parseFloat(getComputedStyle(node).getPropertyValue('--game-dialog-content-gap')),overflow:[...node.querySelectorAll('.sn-point-legend .sn-number-card')].map(card=>Math.max(0,card.getBoundingClientRect().bottom-legend!.getBoundingClientRect().bottom)),pageWidth:document.documentElement.scrollWidth-innerWidth};});
 expect(Math.abs(boxes.gap-boxes.expected)).toBeLessThanOrEqual(1);for(const overflow of boxes.overflow)expect(overflow).toBeLessThanOrEqual(1);expect(boxes.pageWidth).toBeLessThanOrEqual(1);await expect(dialog.getByRole('button',{name:'关闭面板',exact:true})).toBeInViewport({ratio:1});await page.screenshot({path:info.outputPath('dialog-gap.png')});
});
for(const preference of [undefined,'b']as const)test('Six Nimmt '+(preference ?? 'default')+' scoreboard updates at landing and survives peer receipts',async({page})=>{
 await page.setViewportSize({width:390,height:844});const value=initial(),channel=await open(page,preference,value),id=(value.view.sixnimmt as unknown as SixNimmtRoomView).playerId;await page.getByRole('button',{name:'打开记分板',exact:true}).click();const dialog=page.getByRole('dialog');
 channel.publish(resolved(value,36));await expect(page.getByTestId('sixnimmt-play')).toHaveAttribute('data-sn-stage','collect');await expect(dialog.locator('[data-sn-dialog-score="'+id+'"] .sn-bull-score b')).toHaveText('0');const peer=resolved(value,36);peer.seq+=2;channel.publish(peer);await expect(dialog).toBeVisible();await expect(dialog.locator('[data-sn-dialog-score="'+id+'"] .sn-bull-score b')).toHaveText('0');await expect(dialog.locator('[data-sn-dialog-score="'+id+'"] .sn-bull-score b')).toHaveText('8');await expect(dialog.locator('[data-sn-dialog-score="'+id+'"]')).toContainText('本局 +8');await expect(dialog).toBeVisible();expect(channel.commands).toHaveLength(0);
});

for(const preference of [undefined,'b']as const)for(const [width,height]of [[320,568],[360,800],[390,844]])for(const owner of [true,false])test('Six Nimmt '+(preference ?? 'default')+' mobile round summary '+width+'×'+height+' '+(owner?'owner':'peer'),async({page},info)=>{
 await page.setViewportSize({width,height});const now=new Date('2027-01-01T00:00:00Z');await page.clock.setFixedTime(now);
 const value=structuredClone(states.find(state=>state.key==='roundEnd')!.view),d=value.view.sixnimmt as unknown as SixNimmtRoomView;
 for(const key of ['schemaVersion','type','roomID','matchID','seq'])delete(d as unknown as Record<string,unknown>)[key];value.seq=2;
 const deadline=new Date(now.getTime()+10000).toISOString();d.roomData.roundTransitionDeadline=deadline;d.roomData.roundResult!.nextRoundDeadline=deadline;
 if(!owner)d.ownerID=d.roomData.playerOrder.find(id=>id!==d.playerId)!;
 const longName='这是一位名字很长的同桌玩家';d.roomData.players[d.roomData.playerOrder[1]].displayName=longName;
 const channel=await open(page,preference,value),summary=page.getByTestId('sixnimmt-round-summary');await expect(summary).toBeVisible();
 await expect(summary.locator('.sn-round-score-row')).toHaveCount(10);await expect(summary.getByRole('table',{name:'本局计分表'})).toBeVisible();
 await readableContrast(page,'.sn-round-rank,.sn-round-player small','[data-game-final-result-standings]',4.5);
 await expect(summary.locator('.sn-round-countdown')).toContainText('10s 后自动进入下一局');await expect(page.locator('.sn-motion-canvas')).toHaveCount(0);
 await expect(summary.getByRole('button',{name:'继续下一局',exact:true})).toHaveCount(owner?1:0);for(const button of await summary.getByRole('button').all())await expect(button).toBeInViewport({ratio:1});
 const measure=()=>summary.evaluate(node=>{const selectors=['[data-game-final-result]','[data-game-final-result-actions]','.sn-round-countdown','.sn-round-secondary'];return{boxes:Object.fromEntries(selectors.map(selector=>{const rect=node.querySelector(selector)!.getBoundingClientRect();return[selector,{x:rect.x,y:rect.y,width:rect.width,height:rect.height}];})),pageOverflow:{x:document.documentElement.scrollWidth-innerWidth,y:document.documentElement.scrollHeight-innerHeight},rootOverflow:node.scrollHeight-node.clientHeight,cells:[...node.querySelectorAll('.sn-round-player')].map(cell=>({width:cell.getBoundingClientRect().width,overflow:cell.scrollWidth-cell.clientWidth})),scrollOwner:node.querySelector('[data-game-scroll-region]')?.getAttribute('data-game-scroll-region')};});
 const before=await measure();expect(before.pageOverflow.x).toBeLessThanOrEqual(1);expect(before.pageOverflow.y).toBeLessThanOrEqual(1);expect(before.rootOverflow).toBeLessThanOrEqual(1);expect(before.scrollOwner).toBe('final-result-body');expect(Math.abs(before.boxes['.sn-round-countdown'].width-before.boxes['[data-game-final-result-actions]'].width)).toBeLessThanOrEqual(1);for(const cell of before.cells){expect(cell.width).toBeGreaterThan(30);expect(cell.overflow).toBeLessThanOrEqual(1);}
 await summary.locator('.sn-round-score-row').last().scrollIntoViewIfNeeded();for(const button of await summary.getByRole('button').all())await expect(button).toBeInViewport({ratio:1});
 await page.clock.setFixedTime(new Date(now.getTime()+2000));await expect(summary.locator('.sn-round-countdown')).toContainText('8s');const peer=structuredClone(value);peer.seq++;channel.publish(peer);await expect(summary).toBeVisible();const after=await measure();for(const [selector,box]of Object.entries(before.boxes))for(const key of ['x','y','width','height']as const)expect(Math.abs(after.boxes[selector][key]-box[key]),selector+'.'+key).toBeLessThanOrEqual(1);
 await summary.getByRole('button',{name:'查看本局牌桌',exact:true}).click();await expect(page.getByTestId('sixnimmt-play')).toBeVisible();await page.getByRole('button',{name:'返回小结',exact:true}).first().click();await expect(summary).toBeVisible();await expect(summary.locator('.sn-round-countdown')).toContainText('8s');
 await page.clock.setFixedTime(new Date(now.getTime()+9900));await expect(summary.locator('.sn-round-countdown')).toContainText('1s');await expect(summary).toBeVisible();expect(channel.commands).toHaveLength(0);
 await page.screenshot({path:info.outputPath('round-summary.png')});writeFileSync(info.outputPath('round-summary-geometry.json'),JSON.stringify({preference,width,height,owner,before,after}));
 await page.clock.setFixedTime(new Date(now.getTime()+10000));const next=initial(10);next.seq=peer.seq+1;const n=next.view.sixnimmt as unknown as SixNimmtRoomView;n.roomData.roundNo=d.roomData.roundNo+1;n.roomData.turnNo=1;channel.publish(next);await expect(summary).toHaveCount(0);await expect(page.getByTestId('sixnimmt-play')).toBeVisible();expect(channel.commands).toHaveLength(0);
});
