import { readFileSync } from 'node:fs';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionSubmitOptions } from '@/features/game-core/model/session';
import type { CatanSession } from '../../hooks/useCatanSession';
import type { GameSnapshot } from '../../model/session';
import { Play } from '.';
vi.mock('@/features/game-core/hooks/useMobileViewport', () => ({ useMobileViewport: () => ({ isMobile: true }) }));
const states=JSON.parse(readFileSync('src/features/dev-preview/game-ui-states.json','utf8'));
beforeEach(()=>{
  vi.stubGlobal('matchMedia',vi.fn(()=>({matches:false,addEventListener:vi.fn(),removeEventListener:vi.fn()})));
  vi.stubGlobal('requestAnimationFrame',vi.fn(()=>1));vi.stubGlobal('cancelAnimationFrame',vi.fn());
  vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue(null);
  HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};
  HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');};
});
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();});
function setup(){
 const frame=structuredClone(states.catan.find((s:{key:string})=>s.key==='action').view);
 const data={...frame.view.catan,schemaVersion:2,type:'ROOM_SYNC',roomID:frame.roomID,matchID:frame.matchID,seq:frame.seq} as GameSnapshot;
 data.roomData.currentPlayer=data.playerId;data.roomData.players[data.playerId].displayName='我';
 data.self!.resources=[5,2,2,2,2];data.self!.usedDevelopment=false;data.self!.development=[1,0,1,0,0];
 data.roomData.bank=[19,19,19,19,19];data.roomData.portRatios=[4,4,4,4,4];data.roomData.deckCount=20;
 const sent:{type:string;payload:Record<string,unknown>;options?:SessionSubmitOptions}[]=[];
 const session={connection:{status:'connected'},feedback:'',submit:vi.fn((type:string,payload:Record<string,unknown>={},options?:SessionSubmitOptions)=>{sent.push({type,payload,options});return true;})} as unknown as CatanSession;
 const input={data,session,onLeave:vi.fn(),onStartNextMatch:vi.fn(),startNextMatchPending:false};
 return{input,sent};
}
const viewSelf=()=>fireEvent.click(screen.getByRole('button',{name:'查看我的公开信息'}));
describe('Catan dialog completion and information persistence',()=>{
 it('uses the fixed action row for legal opponents and submits the chosen identity',()=>{
  const {input,sent}=setup();input.data.roomData.gameStatus='steal';input.data.roomData.victims=input.data.roomData.playerOrder.filter(id=>id!==input.data.playerId);
  const {container}=render(<Play {...input}/>),primary=container.querySelector('[data-game-primary-action]') as HTMLElement;
  expect(screen.queryByRole('button',{name:'选择一位相邻对手'})).toBeNull();
  for(const id of input.data.roomData.victims){const name='随机拿取'+input.data.roomData.players[id].displayName+'的 1 张资源';expect(within(primary).getByRole('button',{name})).toBeTruthy();}
  const id=input.data.roomData.victims.at(-1)!;fireEvent.click(within(primary).getByRole('button',{name:'随机拿取'+input.data.roomData.players[id].displayName+'的 1 张资源'}));
  expect(sent[0].type).toBe('game_steal');expect(sent[0].payload).toEqual({playerID:id});
 });
 it('explains the use of every development card, including unavailable ones',()=>{
  const {input}=setup();render(<Play {...input}/>);fireEvent.click(screen.getByRole('button',{name:'发展卡'}));
  const dialog=screen.getByRole('dialog');
  for(const [name,text]of [['骑士','随机拿取相邻对手'],['修路','免费修建最多2条道路'],['丰收','可以选择同一种类'],['垄断','取得所有对手'],['胜利点','无需打出']]){
   expect(within(dialog).getByRole('heading',{name}).closest('article')!.textContent).toContain(text);
  }
 });
 it('shows purchase success only after acceptance and preserves newly opened information',()=>{
  const {input,sent}=setup();const {rerender}=render(<Play {...input}/>);
  fireEvent.click(screen.getByRole('button',{name:'购买发展卡'}));fireEvent.click(screen.getByRole('button',{name:'确认购买发展卡'}));
  expect(screen.queryByText('发展卡购买成功')).toBeNull();input.session.feedback='资源不足';rerender(<Play {...input}/>);
  expect(screen.queryByText('发展卡购买成功')).toBeNull();fireEvent.click(screen.getByRole('button',{name:'关闭面板'}));viewSelf();
  const dialog=screen.getByRole('dialog',{name:'我的公开信息'});act(()=>sent[0].options!.onAccepted!());
  expect(screen.getByText('发展卡购买成功')).toBeTruthy();expect(screen.getByRole('dialog',{name:'我的公开信息'})).toBe(dialog);
 });
 it('keeps the same information dialog through another player and phase update',()=>{
  const {input}=setup();const {rerender}=render(<Play {...input}/>);viewSelf();
  expect(screen.getByRole('timer')).toBeTruthy();
  const dialog=screen.getByRole('dialog',{name:'我的公开信息'}),close=within(dialog).getByRole('button',{name:'关闭面板'});
  const next=structuredClone(input.data);next.seq++;next.roomData.phaseVersion++;next.roomData.currentPlayer=next.roomData.playerOrder.find(id=>id!==next.playerId)!;next.roomData.gameStatus='roll';
  rerender(<Play {...input} data={next}/>);
  expect(screen.getByRole('dialog',{name:'我的公开信息'})).toBe(dialog);expect(within(dialog).getByRole('button',{name:'关闭面板'})).toBe(close);
  expect(screen.queryByRole('timer')).toBeNull();
  next.seq++;next.roomData.currentPlayer=next.playerId;rerender(<Play {...input} data={next}/>);
  expect(screen.getByRole('timer')).toBeTruthy();expect(screen.getByRole('dialog',{name:'我的公开信息'})).toBe(dialog);
 });
 it('keeps bank trade open for consecutive exchanges and refreshes resources',()=>{
  const {input,sent}=setup();input.data.self!.resources[0]=9;const {rerender}=render(<Play {...input}/>);
  fireEvent.click(screen.getByRole('button',{name:'交易'}));
  const dialog=screen.getByRole('dialog',{name:'给你的下一步，找点资源。'});fireEvent.click(within(dialog).getByRole('button',{name:'银行与港口'}));
  for(const remaining of [5,1]){
   fireEvent.click(within(dialog).getByRole('button',{name:'确认兑换 · 4 换 1'}));
   expect(sent.at(-1)!.type).toBe('game_bank_trade');expect(sent.at(-1)!.options?.onAccepted).toBeUndefined();expect(screen.getByRole('dialog')).toBe(dialog);
   const next=structuredClone(input.data);next.seq++;next.self!.resources[0]=remaining;next.self!.resources[3]++;next.roomData.bank[3]--;
   input.data=next;rerender(<Play {...input}/>);
   expect(screen.getByRole('dialog')).toBe(dialog);expect(within(dialog).getByRole('button',{name:'给出木材'}).textContent).toContain('持有 '+remaining);
   expect(within(dialog).getByRole('button',{name:'给出木材'}).getAttribute('aria-pressed')).toBe('true');
  }
  expect(within(dialog).getByRole('button',{name:'确认兑换 · 4 换 1'}).hasAttribute('disabled')).toBe(true);
  fireEvent.click(within(dialog).getByRole('button',{name:'关闭面板'}));expect(screen.queryByRole('dialog')).toBeNull();
 });
 it('does not let a late trade result close newly opened information',()=>{
  const {input,sent}=setup();render(<Play {...input}/>);fireEvent.click(screen.getByRole('button',{name:'交易'}));
  let dialog=screen.getByRole('dialog');fireEvent.click(within(dialog).getByRole('button',{name:'向其他船员发出报价'}));
  fireEvent.click(within(dialog).getByRole('button',{name:'关闭面板'}));viewSelf();dialog=screen.getByRole('dialog');
  act(()=>sent[0].options?.onAccepted?.());expect(screen.getByRole('dialog',{name:'我的公开信息'})).toBe(dialog);
 });
 it('keeps development information while another player acts',()=>{
  const {input}=setup();input.data.roomData.currentPlayer=input.data.roomData.playerOrder.find(id=>id!==input.data.playerId)!;
  const {rerender}=render(<Play {...input}/>);fireEvent.click(screen.getByRole('button',{name:'发展卡'}));
  const dialog=screen.getByRole('dialog',{name:'给手里，留一条暗线。'});
  const next=structuredClone(input.data);next.seq++;next.roomData.phaseVersion++;next.roomData.gameStatus='roll';
  rerender(<Play {...input} data={next}/>);expect(screen.getByRole('dialog',{name:'给手里，留一条暗线。'})).toBe(dialog);
 });
 it('closes a played knight only after its authoritative acceptance',()=>{
  const {input,sent}=setup();render(<Play {...input}/>);fireEvent.click(screen.getByRole('button',{name:'发展卡'}));
  const dialog=screen.getByRole('dialog');fireEvent.click(within(dialog).getByRole('button',{name:'打出骑士'}));
  expect(screen.getByRole('dialog')).toBe(dialog);expect(sent[0].type).toBe('game_play_development');
  act(()=>sent[0].options!.onAccepted!());expect(screen.queryByRole('dialog')).toBeNull();
 });
 for(const kind of ['end','purchase']){
  it('closes '+kind+' confirmation after acceptance',()=>{
   const {input,sent}=setup();const {rerender}=render(<Play {...input}/>);
   fireEvent.click(screen.getByRole('button',{name:kind==='end'?'结束回合':'购买发展卡'}));
   const dialog=screen.getByRole('dialog');fireEvent.click(within(dialog).getByRole('button',{name:kind==='end'?'确认结束回合':'确认购买发展卡'}));
   expect(screen.getByRole('dialog')).toBe(dialog);
   input.session.feedback='操作未完成，请重试';rerender(<Play {...input}/>);expect(within(dialog).getByText('操作未完成，请重试')).toBeTruthy();
   input.session.feedback='';rerender(<Play {...input}/>);act(()=>sent[0].options!.onAccepted!());expect(screen.queryByRole('dialog')).toBeNull();
  });
 }
 it('completes only this turn discard task and does not reopen it on a stale peer update',()=>{
  const {input,sent}=setup();input.data.roomData.gameStatus='discard';input.data.roomData.discards={[input.data.playerId]:2};
  const {rerender}=render(<Play {...input}/>);
  let dialog=screen.getByRole('dialog');fireEvent.click(within(dialog).getByRole('button',{name:'增加弃掉的木材'}));fireEvent.click(within(dialog).getByRole('button',{name:'增加弃掉的木材'}));
  fireEvent.click(within(dialog).getByRole('button',{name:'确认弃掉 2 张资源 · 已选 2'}));
  expect(screen.getByRole('dialog')).toBe(dialog);act(()=>sent[0].options!.onAccepted!());expect(screen.queryByRole('dialog')).toBeNull();
  const next=structuredClone(input.data);next.seq++;next.roomData.phaseVersion++;rerender(<Play {...input} data={next}/>);expect(screen.queryByRole('dialog')).toBeNull();
  next.roomData.turnNumber++;rerender(<Play {...input} data={next}/>);dialog=screen.getByRole('dialog');expect(dialog).toBeTruthy();
 });
 for(const kind of ['road','settlement','city']){
  it('restores the normal toolbar after accepted '+kind+' without a phase change',()=>{
   const {input,sent}=setup();input.data.self!.resources=[5,5,5,5,5];
   const board=input.data.roomData.board;
   const target=kind==='road'?board.edges.find(e=>!e.owner)!.id:kind==='city'?board.vertices.find(v=>v.owner===input.data.playerId&&v.level===1)!.id:board.vertices.find(v=>!v.owner)!.id;
   input.data.roomData.legalBuilds=[{kind,target,cost:kind==='city'?[0,0,0,2,3]:kind==='settlement'?[1,1,1,1,0]:[1,1,0,0,0]}];
   const {container,rerender}=render(<Play {...input}/>);
   fireEvent.click(screen.getByRole('button',{name:'建造'+(kind==='road'?'道路':kind==='settlement'?'村庄':'城市')}));
   fireEvent.click(screen.getByRole('button',{name:'选择候选 A'}));
   const confirm=kind==='city'?'确认升级城市':'确认建造'+(kind==='road'?'道路':'村庄');
   fireEvent.click(screen.getByRole('button',{name:confirm}));expect(screen.getByRole('button',{name:confirm})).toBeTruthy();
   const next=structuredClone(input.data);next.seq++;next.roomData.legalBuilds=[];next.self!.resources=[0,0,0,0,0];
   act(()=>sent[0].options!.onAccepted!());rerender(<Play {...input} data={next}/>);
   expect(next.roomData.phaseVersion).toBe(input.data.roomData.phaseVersion);
   expect(container.querySelector('.ct-command-top')).toBeTruthy();expect(screen.queryByRole('button',{name:confirm})).toBeNull();
   expect(screen.getByRole('button',{name:'结束回合'})).toBeTruthy();
  });
 }
 it('keeps a rejected build selected and leaves unrelated information open after acceptance',()=>{
  const {input,sent}=setup();const target=input.data.roomData.board.edges.find(e=>!e.owner)!.id;
  input.data.roomData.legalBuilds=[{kind:'road',target,cost:[1,1,0,0,0]}];
  const {rerender}=render(<Play {...input}/>);fireEvent.click(screen.getByRole('button',{name:'建造道路'}));fireEvent.click(screen.getByRole('button',{name:'选择候选 A'}));
  fireEvent.click(screen.getByRole('button',{name:'确认建造道路'}));input.session.feedback='资源不足';rerender(<Play {...input}/>);
  expect(screen.getByRole('button',{name:'确认建造道路'})).toBeTruthy();expect(screen.queryByRole('button',{name:'结束回合'})).toBeNull();
  viewSelf();const dialog=screen.getByRole('dialog',{name:'我的公开信息'});act(()=>sent[0].options!.onAccepted!());
  expect(screen.getByRole('dialog',{name:'我的公开信息'})).toBe(dialog);
 });

});
