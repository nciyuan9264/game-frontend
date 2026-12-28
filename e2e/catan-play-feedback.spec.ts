import { expect, test, type Page, type WebSocketRoute } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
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
const geometry=(page:Page)=>page.evaluate(()=>Object.fromEntries(['.ct-board','.ct-board>svg','[data-game-board-actions]','[data-game-primary-action]'].map(selector=>{const r=document.querySelector(selector)!.getBoundingClientRect();return[selector,{top:r.top,left:r.left,width:r.width,height:r.height}];})));
async function stable(page:Page,before:Awaited<ReturnType<typeof geometry>>){
 const after=await geometry(page);for(const [selector,rect]of Object.entries(after))for(const key of ['top','left','width','height']as const)expect(Math.abs(rect[key]-before[selector][key]),selector+'.'+key).toBeLessThanOrEqual(1);
}
for(const [width,height,count]of [[320,568,1],[320,568,2],[320,568,3],[360,800,3],[390,844,1],[390,844,2],[390,844,3],[1024,768,3],[1440,900,1],[1440,900,2],[1440,900,3]]){
 test('Catan theft choices remain visible '+width+'×'+height+' opponents='+count,async({page},info)=>{
  await page.setViewportSize({width,height});const initial=frame('steal'),view=initial.view.catan as unknown as CatanRoomView;
  view.roomData.victims=view.roomData.playerOrder.filter(id=>id!==view.playerId).slice(0,count);
  for(const id of view.roomData.victims)view.roomData.players[id].displayName+=' · 一位昵称很长的船员';
  const channel=await open(page,initial),before=await geometry(page),choices=page.locator('.ct-victim-actions>button');
  await expect(choices).toHaveCount(count);await expect(page.getByRole('button',{name:'选择一位相邻对手',exact:true})).toHaveCount(0);
  const row=await page.locator('[data-game-primary-action]').boundingBox();expect(row!.height).toBe(44);
  for(const choice of await choices.all()){await expect(choice).toBeEnabled();await expect(choice).toBeInViewport({ratio:1});expect((await choice.boundingBox())!.height).toBe(44);}
  const boxes=await choices.evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().top));for(const top of boxes)expect(Math.abs(top-boxes[0])).toBeLessThanOrEqual(1);
  const noScroll=async()=>expect(await page.locator('[data-game-action-body]').evaluate(node=>node.scrollHeight-node.clientHeight)).toBeLessThanOrEqual(1);await noScroll();
  await page.screenshot({path:info.outputPath('visible-theft-choices.png')});await choices.last().click();await expect.poll(()=>channel.commands.length).toBe(1);
  expect(channel.commands[0].type).toBe('game_steal');expect(channel.commands[0].payload).toMatchObject({catan:{steal:{playerID:view.roomData.victims.at(-1)}}});
  for(const choice of await choices.all())await expect(choice).toBeDisabled();await stable(page,before);
  channel.ack(channel.commands[0],false);await expect(page.locator('.ct-action-panel')).toContainText('资源不足，请重新选择。');await noScroll();
  for(const choice of await choices.all())await expect(choice).toBeEnabled();await choices.last().click();await expect.poll(()=>channel.commands.length).toBe(2);
  const next=structuredClone(initial);next.seq++;const after=next.view.catan as unknown as CatanRoomView;after.roomData.gameStatus='action';after.roomData.victims=[];after.roomData.phaseVersion++;after.self!.resources[0]++;
  after.roomData.activityLog.push({id:(after.roomData.activityLog.at(-1)?.id??0)+1,kind:'steal',target:0,playerID:after.playerId,turnNumber:after.roomData.turnNumber,message:'随机拿取1张资源'});
  channel.publish(next);channel.ack(channel.commands[1]);await expect(page.locator('.ct-victim-actions')).toHaveCount(0);await expect(page.getByRole('button',{name:'结束回合',exact:true})).toBeEnabled();await stable(page,before);
 });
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

for(const [width,height]of [[320,568],[360,800],[390,844],[1024,768],[1440,900],[2560,1440]]){
 test('Catan balanced icon controls, purchase receipt and card purposes '+width+'×'+height,async({page},info)=>{
  await page.setViewportSize({width,height});const initial=frame(),channel=await open(page,initial),before=await geometry(page);
  const buttons=page.locator('.ct-command-top>.ct-build-actions>button'),boxes=await buttons.evaluateAll(nodes=>nodes.map(node=>{const r=node.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height};}));
  expect(boxes).toHaveLength(4);expect(Math.abs(boxes[0].y-boxes[1].y)).toBeLessThanOrEqual(1);expect(Math.abs(boxes[2].y-boxes[3].y)).toBeLessThanOrEqual(1);
  expect(boxes[2].y).toBeGreaterThanOrEqual(boxes[0].y+44);expect(Math.abs(boxes[0].x-boxes[2].x)).toBeLessThanOrEqual(1);
  for(const button of await buttons.all()){await expect(button.locator(':scope>svg')).toHaveCount(1);await expect(button).toBeInViewport({ratio:1});expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);}
  const dice=await page.locator('.ct-dice-roll').boundingBox(),menu=await page.locator('.ct-command-top>.ct-build-actions').boundingBox();
  expect(dice!.x+dice!.width).toBeLessThanOrEqual(menu!.x-6);expect(Math.abs(dice!.y+dice!.height/2-menu!.y-menu!.height/2)).toBeLessThanOrEqual(1);
  await page.getByRole('button',{name:'购买发展卡',exact:true}).click();const purchase=page.getByRole('dialog',{name:'购买一张发展卡？'});
  await purchase.getByRole('button',{name:'确认购买发展卡',exact:true}).click();await expect.poll(()=>channel.commands.length).toBe(1);await expect(page.locator('.ct-purchase-success')).toHaveCount(0);
  channel.ack(channel.commands[0],false);await expect(purchase).toContainText('资源不足，请重新选择。');await expect(page.locator('.ct-purchase-success')).toHaveCount(0);await stable(page,before);
  await purchase.getByRole('button',{name:'确认购买发展卡',exact:true}).click();await expect.poll(()=>channel.commands.length).toBe(2);
  const next=structuredClone(initial);next.seq++;const after=next.view.catan as unknown as CatanRoomView;after.roomData.deckCount--;after.self!.newDevelopment[0]++;
  for(const resource of [2,3,4])after.self!.resources[resource]--;
  after.roomData.activityLog.push({id:(after.roomData.activityLog.at(-1)?.id??0)+1,kind:'buy_development',playerID:after.playerId,target:0,turnNumber:after.roomData.turnNumber,message:'购买发展卡'});
  channel.publish(next);channel.ack(channel.commands[1],true,next.seq);await expect(purchase).toHaveCount(0);await expect(page.locator('.ct-purchase-success')).toContainText('发展卡购买成功');
  await stable(page,before);for(const button of await buttons.all())await expect(button).toBeInViewport({ratio:1});
  await expect(page.locator('.ct-purchase-success')).toBeInViewport({ratio:1});await page.screenshot({path:info.outputPath('purchase-and-controls.png')});
  await page.getByRole('button',{name:width<768?'发展卡':'查看我的发展卡',exact:true}).click();const cards=page.getByRole('dialog',{name:'给手里，留一条暗线。'});
  await expect(cards.locator('.ct-card-purpose')).toHaveCount(5);await expect(cards.locator('[data-catan-development-card="骑士"] .ct-card-purpose')).toContainText('随机拿取相邻对手');
  const rail=cards.getByRole('region',{name:'我的发展卡',exact:true}),limits=await rail.evaluate(node=>({step:node.clientWidth,max:node.scrollWidth-node.clientWidth}));
  await rail.focus();for(let step=1;step<=2&&limits.max>0;step++){await page.keyboard.press('ArrowRight');await expect.poll(()=>rail.evaluate(node=>node.scrollLeft)).toBeGreaterThanOrEqual(Math.min(step*limits.step,limits.max)-2);}
  const victory=cards.locator('[data-catan-development-card="胜利点"] .ct-card-purpose');await expect(victory).toContainText('秘密计1分，无需打出');await expect(victory).toBeInViewport({ratio:1});
  await page.screenshot({path:info.outputPath('development-purposes.png')});await cards.getByRole('button',{name:'关闭面板',exact:true}).click();await stable(page,before);
 });
}

for(const width of [390,1440])for(const reduced of [false,true]){
 test('Catan confirmed build, harvest and robber feedback '+width+' reduced='+reduced,async({page},info)=>{
  await page.addInitScript(()=>{
   const events:string[]=[];Object.assign(window,{catanMotionEvents:events});
   document.addEventListener('animationstart',event=>{if(event.animationName.startsWith('ct-'))events.push(event.animationName);});
  });
  await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});await page.setViewportSize({width,height:width===390?844:900});let current=frame();const channel=await open(page,current),before=await geometry(page);
  await page.evaluate(()=>{const samples:Record<string,{top:number;left:number;width:number;height:number}>[]=[];Object.assign(window,{catanMotionRects:samples,catanCaptureMotion:true});const tick=()=>{samples.push(Object.fromEntries(['.ct-board','.ct-board>svg','[data-game-board-actions]','[data-game-primary-action]'].map(selector=>{const r=document.querySelector(selector)!.getBoundingClientRect();return[selector,{top:r.top,left:r.left,width:r.width,height:r.height}];})));const events=(window as unknown as {catanMotionEvents:string[]}).catanMotionEvents;if(document.querySelector('.ct-robber')?.getAnimations().some(animation=>animation.id==='catan-robber-move')&&!events.includes('robber-transform'))events.push('robber-transform');if((window as unknown as {catanCaptureMotion:boolean}).catanCaptureMotion)requestAnimationFrame(tick);};requestAnimationFrame(tick);});
  const events=()=>page.evaluate(()=>(window as unknown as {catanMotionEvents:string[]}).catanMotionEvents);
  await expect(page.locator('[data-catan-built-road],[data-catan-built-building],[data-catan-harvest]')).toHaveCount(0);
  const publish=(kind:string,target:number,update:(view:CatanRoomView)=>void)=>{const next=structuredClone(current);next.seq++;const view=next.view.catan as unknown as CatanRoomView;update(view);view.roomData.activityLog.push({id:(view.roomData.activityLog.at(-1)?.id??0)+1,kind,target,playerID:view.playerId,turnNumber:view.roomData.turnNumber,message:'操作已完成'});channel.publish(next);current=next;return view;};
  const original=current.view.catan as unknown as CatanRoomView,road=original.roomData.board.edges.find(edge=>!edge.owner)!.id;
  publish('build_road',road,view=>{view.roomData.board.edges[road].owner=view.playerId;view.self!.resources[0]--;view.self!.resources[1]--;});
  await expect(page.locator('[data-catan-piece="road"]')).toHaveCount(original.roomData.board.edges.filter(edge=>edge.owner).length+1);
  await expect(page.locator('[data-catan-built-road]')).toHaveCount(reduced?0:1);if(!reduced)await expect.poll(events).toContain('ct-road-draw');await stable(page,before);
  const city=(current.view.catan as unknown as CatanRoomView).roomData.board.vertices.find(vertex=>vertex.owner===original.playerId&&vertex.level===1)!.id;
  publish('build_city',city,view=>{view.roomData.board.vertices[city].level=2;view.playerData[view.playerId].score++;});
  await expect(page.locator('[data-catan-piece="city"]')).toHaveCount(1);await expect(page.locator('[data-catan-built-building]')).toHaveCount(reduced?0:1);if(!reduced)await expect.poll(events).toContain('ct-piece-land');await stable(page,before);
  const rolled=publish('roll',0,view=>{view.roomData.dice=[4,5];view.self!.resources[0]++;});
  await expect(page.locator('.ct-dice-total output')).toHaveText('9');await expect(page.locator('[data-catan-harvest]')).toHaveCount(reduced?0:rolled.roomData.board.tiles.filter(tile=>tile.number===9&&tile.id!==rolled.roomData.robber).length);
  await expect(page.locator('.ct-resource-change')).toHaveCount(reduced?0:1);if(!reduced)await expect.poll(events).toContain('ct-harvest');await stable(page,before);await page.screenshot({path:info.outputPath('confirmed-harvest.png')});
  const nextRobber=rolled.roomData.board.tiles.find(tile=>tile.id!==rolled.roomData.robber)!.id;
  publish('move_robber',nextRobber,view=>{view.roomData.robber=nextRobber;});await expect(page.locator('.ct-robber')).toHaveCount(1);
  if(!reduced)await expect.poll(events).toContain('robber-transform');else await expect(page.locator('.ct-robber-moving')).toHaveCount(0);await stable(page,before);
  await expect(page.locator('[data-catan-built-road],[data-catan-built-building],[data-catan-harvest],.ct-resource-change,.ct-robber-moving')).toHaveCount(0);
  const catchup=structuredClone(current);catchup.seq+=2;const resumed=catchup.view.catan as unknown as CatanRoomView;
  for(const kind of ['roll','end_turn'])resumed.roomData.activityLog.push({id:(resumed.roomData.activityLog.at(-1)?.id??0)+1,kind,playerID:resumed.playerId,target:0,turnNumber:resumed.roomData.turnNumber,message:'恢复状态'});
  resumed.roomData.dice=[1,2];channel.publish(catchup);await expect(page.locator('.ct-dice-total output')).toHaveText('3');await expect(page.locator('.ct-dice-roll')).toHaveAttribute('data-dice-motion','idle');
  await expect(page.locator('[data-catan-harvest],.ct-resource-change')).toHaveCount(0);await stable(page,before);
  const captured=await page.evaluate(()=>{Object.assign(window,{catanCaptureMotion:false});return{events:(window as unknown as {catanMotionEvents:string[]}).catanMotionEvents,samples:(window as unknown as {catanMotionRects:Record<string,{top:number;left:number;width:number;height:number}>[]}).catanMotionRects};});
  writeFileSync(info.outputPath('motion-frames.json'),JSON.stringify({before,...captured},null,2));
  if(reduced)expect(captured.events).toEqual([]);expect(captured.samples.length).toBeGreaterThan(3);
  for(const sample of captured.samples)for(const [selector,rect]of Object.entries(sample))for(const key of ['top','left','width','height']as const)expect(Math.abs(rect[key]-before[selector][key]),selector+'.'+key).toBeLessThanOrEqual(1);
 });
}

test('Catan three-road junctions keep the owner color through every joint',async({page},info)=>{
 await page.setViewportSize({width:390,height:844});const initial=frame(),view=initial.view.catan as unknown as CatanRoomView,board=view.roomData.board;
 const joint=board.vertices.find(vertex=>board.edges.filter(edge=>edge.a===vertex.id||edge.b===vertex.id).length===3)!;
 const edges=board.edges.filter(edge=>edge.a===joint.id||edge.b===joint.id);joint.owner='';for(const edge of edges)edge.owner=view.playerId;
 await open(page,initial);await expect(page.locator('[data-catan-road-outline]')).toHaveCount(2);
 const samples=await page.evaluate(async({joint,edges})=>{
  const group=document.querySelector('.ct-road-network')!,lines=edges.map(edge=>[...group.querySelectorAll('line')].find(line=>{
   const a={x:Number(line.getAttribute('x1')),y:Number(line.getAttribute('y1'))},b={x:Number(line.getAttribute('x2')),y:Number(line.getAttribute('y2'))};
   const px=joint.x*24*Math.sqrt(3),py=joint.y*24;return Math.hypot(a.x-px,a.y-py)<.1&&Math.hypot(b.x-edge.other.x*24*Math.sqrt(3),b.y-edge.other.y*24)<.1||Math.hypot(b.x-px,b.y-py)<.1&&Math.hypot(a.x-edge.other.x*24*Math.sqrt(3),a.y-edge.other.y*24)<.1;
  })!);
  const x=joint.x*24*Math.sqrt(3),y=joint.y*24,svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('xmlns','http://www.w3.org/2000/svg');svg.setAttribute('viewBox',(x-20)+' '+(y-20)+' 40 40');svg.setAttribute('width','320');svg.setAttribute('height','320');svg.append(group.cloneNode(true));
  const canvas=document.createElement('canvas');canvas.width=320;canvas.height=320;const ctx=canvas.getContext('2d')!,image=new Image(),url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));
  await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error('road rasterization'));image.src=url;});ctx.drawImage(image,0,0);URL.revokeObjectURL(url);
  return lines.map((line,index)=>{const dx=edges[index].other.x*24*Math.sqrt(3)-x,dy=edges[index].other.y*24-y,length=Math.hypot(dx,dy);const pixel=Array.from(ctx.getImageData(Math.round((20+dx/length*3.5)*8),Math.round((20+dy/length*3.5)*8),1,1).data);return{pixel,color:line.getAttribute('stroke')!};});
 },{joint:{x:joint.x,y:joint.y},edges:edges.map(edge=>({other:board.vertices[edge.a===joint.id?edge.b:edge.a]}))});
 for(const {pixel,color}of samples){const expected=color.slice(1).match(/../g)!.map(part=>parseInt(part,16));for(let i=0;i<3;i++)expect(Math.abs(pixel[i]-expected[i])).toBeLessThanOrEqual(3);expect(pixel[3]).toBe(255);}
 await page.screenshot({path:info.outputPath('connected-road-junction.png')});
});
