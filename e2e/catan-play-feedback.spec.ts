import { expect, test, type Page, type WebSocketRoute } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { CatanRoomView } from '../src/api/generated/game-platform';
import { installCompositionGame, type CompositionSnapshot } from './helpers/game-composition';
const states=JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-states.json',import.meta.url),'utf8')).catan as {key:string;view:CompositionSnapshot}[];
test.describe.configure({mode:'parallel'});
function frame(key='action',seq=1) {
 const value=structuredClone(states.find(s=>s.key===key)!.view);value.seq=seq;
 // The protocol view carries game data; sequence and identity belong to its envelope.
 for(const key of ['schemaVersion','type','roomID','matchID','seq'])delete (value.view.catan as unknown as Record<string,unknown>)[key];
 const view=value.view.catan as unknown as CatanRoomView;
 view.roomData.currentPlayer=view.playerId;view.self!.resources=[5,2,2,2,2];view.roomData.bank=[19,19,19,19,19];
 view.roomData.portRatios=[4,4,4,4,4];view.roomData.deckCount=20;view.self!.development=[1,0,1,0,0];view.self!.newDevelopment=[0,0,0,0,0];view.self!.usedDevelopment=false;
 view.playerData[view.playerId].resourceCount=13;
 return value;
}
async function open(page:Page,initial:CompositionSnapshot){
 const game=await installCompositionGame(page,'catan',{playSnapshot:initial});game.startPlay();
 let channel:WebSocketRoute|undefined;
 const commands:{commandID:string;type:string;payload:Record<string,unknown>}[]=[];
 await page.routeWebSocket('**',socket=>{channel=socket;socket.send(JSON.stringify(initial));socket.onMessage(message=>commands.push(JSON.parse(String(message))));});
 await page.goto('/game/catan/match?roomID='+game.roomID);await expect(page.locator('.ct-board')).toBeVisible();await page.evaluate(()=>document.fonts.ready);
 return{
  commands,
  publish:(value:CompositionSnapshot)=>channel!.send(JSON.stringify(value)),
  ack:(command:typeof commands[number],accepted=true,seq=initial.seq+1)=>channel!.send(JSON.stringify({schemaVersion:2,type:'COMMAND_RESULT',roomID:initial.roomID,matchID:initial.matchID,seq,commandID:command.commandID,accepted,message:accepted?'':'资源不足，请重新选择。'})),
 };
}
const geometry=(page:Page)=>page.evaluate(()=>Object.fromEntries(['.ct-board','[data-game-board-actions]','[data-game-primary-action]'].map(selector=>{const r=document.querySelector(selector)!.getBoundingClientRect();return[selector,{top:r.top,left:r.left,width:r.width,height:r.height}];})));
async function stable(page:Page,before:Awaited<ReturnType<typeof geometry>>){
 const after=await geometry(page);for(const [selector,rect]of Object.entries(after))for(const key of ['top','left','width','height']as const)expect(Math.abs(rect[key]-before[selector][key]),selector+'.'+key).toBeLessThanOrEqual(1);
}
for(const [width,height]of [[320,568],[390,844],[1024,768],[1440,900]]){
 test('Catan compact resources and authoritative dice at '+width+'×'+height,async({page},info)=>{
  await page.setViewportSize({width,height});const initial=frame('roll'),channel=await open(page,initial),before=await geometry(page);
  const resourceCells=page.locator('.ct-resource-hand:visible>div');await expect(resourceCells).toHaveCount(5);
  for(const cell of await resourceCells.all())expect((await cell.boundingBox())!.height).toBeLessThanOrEqual(19);
  await expect(page.locator('.ct-dice-roll')).toHaveAttribute('data-canvas-ready','true');
  for(const die of await page.locator('[data-catan-die]').all())expect((await die.boundingBox())!.width).toBeGreaterThanOrEqual(48);
  await expect(page.locator('.ct-board .ct-resource-hand')).toHaveCount(1);
  const diceBox=await page.locator('.ct-dice-roll').boundingBox(),menuBox=await page.locator('.ct-command-top>.ct-build-actions').boundingBox();
  expect(diceBox!.x+diceBox!.width).toBeLessThanOrEqual(menuBox!.x-6);
  for(const cell of await resourceCells.all()){expect(await cell.evaluate(e=>getComputedStyle(e).borderTopWidth)).toBe('0px');}
  await page.getByRole('button',{name:'掷骰子',exact:true}).click();
  await expect.poll(()=>channel.commands.length).toBe(1);await expect(page.locator('.ct-dice-roll')).toHaveAttribute('data-dice-motion','rolling');
  await expect(page.locator('.ct-dice-total output')).toHaveText('待掷');await stable(page,before);
  const next=frame('action',2),view=next.view.catan as unknown as CatanRoomView;
  channel.publish(next);channel.ack(channel.commands[0]);
  await expect(page.locator('.ct-dice-total output')).toHaveText(String(view.roomData.dice[0]+view.roomData.dice[1]));
  await stable(page,before);
  if(width<768)for(const name of ['建造道路','建造村庄','建造城市','购买发展卡'])await expect(page.getByRole('button',{name,exact:true})).toBeInViewport({ratio:1});
  const expectedRoads=view.roomData.board.edges.filter(e=>e.owner).length,expectedBuildings=view.roomData.board.vertices.filter(v=>v.owner).length;
  await expect(page.locator('[data-catan-piece="road"]')).toHaveCount(expectedRoads);
  await expect(page.locator('[data-catan-piece="settlement"],[data-catan-piece="city"]')).toHaveCount(expectedBuildings);
  await page.screenshot({path:info.outputPath('dice-and-pieces.png')});
 });
}
for(const [width,height]of [[390,844],[1440,900]]){
 for(const confirmation of ['ack','snapshot']as const){
  test('Catan player trading stays open through '+confirmation+' and peer responses '+width,async({page},info)=>{
   await page.setViewportSize({width,height});let current=frame();const initialView=current.view.catan as unknown as CatanRoomView;
   const self=initialView.playerId,peer=initialView.roomData.playerOrder.find(id=>id!==self)!,peerName=initialView.roomData.players[peer].displayName;
   const channel=await open(page,current),before=await geometry(page);let count=0;
   await page.getByRole('button',{name:width<768?'交易':'发起交易',exact:true}).click();
   const dialog=page.getByRole('dialog',{name:'给你的下一步，找点资源。'});await dialog.evaluate(e=>e.setAttribute('data-trade-instance','retained'));
   const publish=async(update:(view:CatanRoomView)=>void,kind?:string)=>{
    const next=structuredClone(current);next.seq++;const view=next.view.catan as unknown as CatanRoomView;update(view);
    if(kind){const id=view.roomData.activityLog.at(-1)?.id??0;view.roomData.activityLog.push({id:id+1,turnNumber:view.roomData.turnNumber,playerID:self,kind,target:0,message:'交易状态已更新'});}
    const command=channel.commands.at(-1)!;
    if(kind&&confirmation==='ack')channel.ack(command,true,next.seq);
    channel.publish(next);
    if(kind){await expect(page.getByRole('button',{name:view.roomData.currentPlayer===self?'结束回合':'接受报价',exact:true})).toBeEnabled();channel.ack(command,true,next.seq);}
    await expect(dialog).toHaveAttribute('data-trade-instance','retained');await expect(dialog).toBeVisible();await stable(page,before);current=next;
   };
   const send=async(label:string,type:string)=>{
    await dialog.getByRole('button',{name:label,exact:true}).click();await expect.poll(()=>channel.commands.length).toBe(++count);expect(channel.commands.at(-1)!.type).toBe(type);await expect(dialog).toBeVisible();
   };
   await send('向其他船员发出报价','game_offer_trade');
   await publish(view=>{view.roomData.offer={id:71,playerID:self,give:[1,0,0,0,0],want:[0,0,0,1,0],responses:{}};},'offer_trade');
   await expect(dialog.getByRole('button',{name:'撤回报价',exact:true})).toBeVisible();
   await publish(view=>{view.roomData.offer!.responses[peer]=true;});
   await expect(dialog.getByRole('button',{name:'与'+peerName+'成交',exact:true})).toBeEnabled();
   await send('与'+peerName+'成交','game_confirm_trade');
   await publish(view=>{view.roomData.offer=undefined;view.self!.resources[0]--;view.self!.resources[3]++;},'confirm_trade');
   await expect(dialog.getByRole('button',{name:'给出木材',exact:true})).toContainText('持有 4');
   await expect(dialog.getByRole('button',{name:'获得麦子',exact:true})).toHaveAttribute('aria-pressed','true');
   await send('向其他船员发出报价','game_offer_trade');
   await publish(view=>{view.roomData.offer={id:72,playerID:self,give:[1,0,0,0,0],want:[0,0,0,1,0],responses:{}};},'offer_trade');
   await send('撤回报价','game_cancel_trade');await publish(view=>{view.roomData.offer=undefined;},'cancel_trade');
   await expect(dialog.getByRole('button',{name:'向其他船员发出报价',exact:true})).toBeEnabled();
   for(const accept of [true,false]){
    await publish(view=>{view.roomData.currentPlayer=peer;view.roomData.offer={id:accept?73:74,playerID:peer,give:[0,0,1,0,0],want:[1,0,0,0,0],responses:{}};});
    await expect(dialog.getByRole('heading',{name:peerName+'的报价',exact:true})).toBeVisible();
    await expect(page.getByRole('timer')).toHaveCount(0);
    await send(accept?'接受报价':'拒绝报价','game_respond_trade');expect(channel.commands.at(-1)!.payload).toMatchObject({catan:{respondTrade:{accept}}});
    await publish(view=>{view.roomData.offer!.responses[self]=accept;},'respond_trade');
    await expect(dialog.locator('.ct-trade-responses>div').filter({has:page.getByText(initialView.roomData.players[self].displayName,{exact:true})})).toContainText(accept?'接受报价':'暂不接受');
   }
   await publish(view=>{view.roomData.offer=undefined;view.roomData.gameStatus='roll';view.roomData.phaseVersion++;});
   await expect(dialog.getByRole('button',{name:'向其他船员发出报价',exact:true})).toBeDisabled();
   await page.screenshot({path:info.outputPath('retained-trade.png')});await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);await stable(page,before);
  });
 }
 test('Catan keeps consecutive bank trades open and closes completed development '+width,async({page})=>{
  await page.setViewportSize({width,height});const initial=frame(),view=initial.view.catan as unknown as CatanRoomView;view.self!.resources[0]=9;
  const channel=await open(page,initial),before=await geometry(page);
  await page.getByRole('button',{name:width<768?'交易':'发起交易',exact:true}).click();
  let dialog=page.getByRole('dialog',{name:'给你的下一步，找点资源。'});await dialog.getByRole('button',{name:'银行与港口'}).click();
  await dialog.evaluate(e=>e.setAttribute('data-trade-instance','retained'));
  await dialog.getByRole('button',{name:'确认兑换 · 4 换 1'}).click();await expect.poll(()=>channel.commands.length).toBe(1);await expect(dialog).toBeVisible();
  channel.ack(channel.commands[0],false);await expect(dialog).toContainText('资源不足，请重新选择。');
  await dialog.getByRole('button',{name:'确认兑换 · 4 换 1'}).click();await expect.poll(()=>channel.commands.length).toBe(2);
  channel.ack(channel.commands[0]);await expect(dialog).toBeVisible();channel.ack(channel.commands[1]);await expect(dialog).toBeVisible();
  let current=initial;
  for(const [index,remaining]of [5,1].entries()){
   if(index){await dialog.getByRole('button',{name:'确认兑换 · 4 换 1'}).click();await expect.poll(()=>channel.commands.length).toBe(3);}
   const next=structuredClone(current);next.seq++;const after=next.view.catan as unknown as CatanRoomView;
   after.self!.resources[0]=remaining;after.self!.resources[3]++;after.roomData.bank[3]--;
   const id=after.roomData.activityLog.at(-1)?.id??0;after.roomData.activityLog.push({id:id+1,turnNumber:after.roomData.turnNumber,playerID:after.playerId,kind:'bank_trade',target:0,message:'完成银行兑换'});
   channel.publish(next);channel.ack(channel.commands.at(-1)!,true,next.seq);
   await expect(dialog).toHaveAttribute('data-trade-instance','retained');await expect(dialog.getByRole('button',{name:'给出木材',exact:true})).toContainText('持有 '+remaining);
   await expect(dialog.getByRole('button',{name:'给出木材',exact:true})).toHaveAttribute('aria-pressed','true');
   await expect(dialog.getByRole('button',{name:'获得麦子',exact:true})).toHaveAttribute('aria-pressed','true');await stable(page,before);current=next;
  }
  await expect(dialog.getByRole('button',{name:'确认兑换 · 4 换 1'})).toBeDisabled();await dialog.getByRole('button',{name:'关闭面板',exact:true}).click();await expect(dialog).toHaveCount(0);
  await page.getByRole('button',{name:width<768?'发展卡':'查看我的发展卡',exact:true}).click();
  dialog=page.getByRole('dialog',{name:'给手里，留一条暗线。'});await dialog.getByRole('button',{name:'打出骑士'}).click();await expect.poll(()=>channel.commands.length).toBe(4);
  await expect(dialog).toBeVisible();channel.ack(channel.commands[3],true,current.seq+1);await expect(dialog).toHaveCount(0);
 });
 test('Catan peer updates and a late own receipt preserve newly opened information '+width,async({page},info)=>{
  await page.setViewportSize({width,height});const initial=frame(),channel=await open(page,initial),view=initial.view.catan as unknown as CatanRoomView;
  const ownName=view.roomData.players[view.playerId].displayName;
  await expect(page.getByRole('timer')).toBeVisible();
  await page.getByRole('button',{name:width<768?'交易':'发起交易',exact:true}).click();let dialog=page.getByRole('dialog');
  await dialog.getByRole('button',{name:'向其他船员发出报价'}).click();await expect.poll(()=>channel.commands.length).toBe(1);await dialog.getByRole('button',{name:'关闭面板',exact:true}).click();
  await page.getByRole('button',{name:'查看'+ownName+'的公开信息',exact:true}).click();dialog=page.getByRole('dialog',{name:ownName+'的公开信息'});
  const close=dialog.getByRole('button',{name:'关闭面板',exact:true});await close.focus();channel.ack(channel.commands[0]);
  await expect(dialog).toBeVisible();const next=frame('roll',2),peer=next.view.catan as unknown as CatanRoomView;peer.roomData.currentPlayer=peer.roomData.playerOrder.find(id=>id!==peer.playerId)!;peer.roomData.phaseVersion++;
  channel.publish(next);await expect(dialog).toBeVisible();await expect(page.getByRole('timer')).toHaveCount(0);await expect(close).toBeFocused();await page.screenshot({path:info.outputPath('retained-info.png')});
  await close.click();await page.getByRole('button',{name:width<768?'发展卡':'查看我的发展卡',exact:true}).click();dialog=page.getByRole('dialog',{name:'给手里，留一条暗线。'});
  const after=frame('action',3),other=after.view.catan as unknown as CatanRoomView;other.roomData.currentPlayer=other.roomData.playerOrder.find(id=>id!==other.playerId)!;other.roomData.phaseVersion+=2;
  channel.publish(after);await expect(dialog).toBeVisible();await expect(page.getByRole('timer')).toHaveCount(0);
  const own=frame('action',4);channel.publish(own);await expect(page.getByRole('timer')).toBeVisible();await expect(dialog).toBeVisible();
 });
}
test('Catan required discard returns to the retained information panel',async({page})=>{
 await page.setViewportSize({width:390,height:844});const initial=frame(),channel=await open(page,initial),view=initial.view.catan as unknown as CatanRoomView;
 const name=view.roomData.players[view.playerId].displayName;await page.getByRole('button',{name:'查看'+name+'的公开信息',exact:true}).click();
 const next=frame('discard',2),discard=next.view.catan as unknown as CatanRoomView;discard.roomData.discards={[discard.playerId]:2};discard.roomData.currentPlayer=discard.roomData.playerOrder.find(id=>id!==discard.playerId)!;channel.publish(next);
 const task=page.getByRole('dialog',{name:'先放下一半，再往前走。'});await expect(task).toBeVisible();
 await task.getByRole('button',{name:'增加弃掉的木材'}).click();await task.getByRole('button',{name:'增加弃掉的木材'}).click();await task.getByRole('button',{name:'确认弃掉 2 张资源 · 已选 2'}).click();
 await expect.poll(()=>channel.commands.length).toBe(1);channel.ack(channel.commands[0]);await expect(task).toHaveCount(0);
 await expect(page.getByRole('dialog',{name:name+'的公开信息'})).toBeVisible();
});

for(const kind of ['road','settlement','city'] as const)for(const confirmation of ['ack','snapshot'] as const){
 test('Catan '+kind+' restores toolbar on '+confirmation+' with unchanged phase',async({page})=>{
  await page.setViewportSize({width:390,height:844});const initial=frame(),view=initial.view.catan as unknown as CatanRoomView;
  view.self!.resources=[5,5,5,5,5];
  const board=view.roomData.board,target=kind==='road'?board.edges.find(e=>!e.owner)!.id:kind==='city'?board.vertices.find(v=>v.owner===view.playerId&&v.level===1)!.id:board.vertices.find(v=>!v.owner)!.id;
  view.roomData.legalBuilds=[{kind,target,cost:kind==='city'?[0,0,0,2,3]:kind==='settlement'?[1,1,1,1,0]:[1,1,0,0,0]}];
  const channel=await open(page,initial),before=await geometry(page);
  await page.getByRole('button',{name:'建造'+(kind==='road'?'道路':kind==='settlement'?'村庄':'城市'),exact:true}).click();
  await page.getByRole('button',{name:'选择候选 A',exact:true}).click();
  const label=kind==='city'?'确认升级城市':'确认建造'+(kind==='road'?'道路':'村庄'),confirm=page.getByRole('button',{name:label,exact:true});
  await confirm.click();await expect.poll(()=>channel.commands.length).toBe(1);await expect(confirm).toBeVisible();
  if(confirmation==='ack'){
   channel.ack(channel.commands[0],false);await expect(page.locator('.ct-action-panel')).toContainText('资源不足，请重新选择。');await expect(confirm).toBeVisible();
   await confirm.click();await expect.poll(()=>channel.commands.length).toBe(2);
  }
  const next=structuredClone(initial);next.seq++;const after=next.view.catan as unknown as CatanRoomView;
  after.roomData.legalBuilds=[];after.self!.resources=[0,0,0,0,0];
  const last=after.roomData.activityLog.at(-1)?.id??0;after.roomData.activityLog.push({id:last+1,turnNumber:after.roomData.turnNumber,playerID:after.playerId,kind:'build_'+kind,target,message:'已完成建造'});
  if(kind==='road')after.roomData.board.edges[target].owner=after.playerId;
  else {after.roomData.board.vertices[target].owner=after.playerId;after.roomData.board.vertices[target].level=kind==='city'?2:1;}
  if(confirmation==='ack')channel.ack(channel.commands.at(-1)!);
  channel.publish(next);await expect(page.locator('.ct-command-top')).toBeVisible();await expect(confirm).toHaveCount(0);
  await expect(page.getByRole('button',{name:'结束回合',exact:true})).toBeEnabled();expect(after.roomData.phaseVersion).toBe(view.roomData.phaseVersion);
  await stable(page,before);
  channel.ack(channel.commands.at(-1)!);await expect(page.locator('.ct-command-top')).toBeVisible();
 });
}
