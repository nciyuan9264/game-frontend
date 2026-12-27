import { GameMatchLayout } from '@/components/GameUI/GameMatchLayout';
import { GameMatchViewport } from '@/components/GameUI/GameMatchViewport';
import { GameSelect } from '@/components/GameUI/GameSelect';
import { GameIconLabel } from '@/components/GameUI/GameIconLabel';
import { useEffect, useState } from 'react';
import { BookOpen, Check, History, Ticket, TrainFront } from 'lucide-react';
import type { CSSProperties } from 'react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameMatchTopbar } from '@/components/GameUI/GameMatchTopbar';
import { Feedback } from '@/components/GameUI/Panel';
import { useMobileViewport } from '@/features/game-core/hooks/useMobileViewport';
import { PlayerCard } from '../../components/PlayerCard';
import { Board, type MapGame } from '../../components/Board';
import { Dialog } from '../../components/Dialog';
import type { TicketToRideSession } from '../../hooks/useTicketToRideSession';
import { CITY, COLORS, COLOR_INFO, ROUTE, ROUTE_POINTS, type Color } from '../../model/catalog';
import { playerName, type GameSnapshot } from '../../model/session';
import { phases } from '../../model/types';
import { Results } from '../Results';

export function mapGame(data: Pick<GameSnapshot, 'roomData' | 'self' | 'playerId'>): MapGame {
 const order = [data.playerId, ...data.roomData.playerOrder.filter(id => id !== data.playerId)].filter(Boolean);
 return { claims: Object.fromEntries(Object.entries(data.roomData.claims).map(([id,owner]) => [id,order.indexOf(owner)])), players: order.map(id => ({ name:playerName(id,data.roomData.players),colorIndex:data.roomData.players[id]?.seatIndex ?? 0 })), legal:data.self?.legalRoutes ?? [] };
}
function TrainCard({ color, count, disabled, selected, onClick }: { color: Color; count?: number; disabled?: boolean; selected?: boolean; onClick?: () => void }) {
 const info = COLOR_INFO[color];
 return <button type="button" className="tr-train-card" aria-label={`${info.name}${count == null ? '' : ` ${count} 张`}`} aria-pressed={selected} disabled={disabled} onClick={onClick} style={{ '--card-color':info.hex, '--card-text':color==='white'||color==='yellow'?'#173c3d':'#fff8e8', '--card-shadow':color==='white'||color==='yellow'?'none':'0 1px 3px #0008' } as CSSProperties}><span>{info.symbol}</span><TrainFront size={20} /><small>{info.name}</small>{count != null && <b>{count}</b>}</button>;
}
function TicketsChoice({ data, session, selected, onSelect, onClose }: { data: GameSnapshot; session: TicketToRideSession; selected: string[]; onSelect: (id: string) => void; onClose: () => void }) {
 const self=data.self!;
 const ready=selected.length>=self.minKeep&&session.connection.status==='connected'&&!session.pending;
 return <Dialog title={self.minKeep===2?'收好初始车票，准备出发。':'为下一程，保留新车票。'} eyebrow="YOUR DESTINATION TICKETS" onClose={onClose} footer={<div className="tr-ticket-choice-footer"><span role="status">已选 {selected.length} 张 · 至少 {self.minKeep} 张</span><ActionButton onClick={onClose}>查看地图</ActionButton><ActionButton variant="primary" disabled={!ready} pending={!!session.pending} onClick={() => session.submit('game_keep_tickets',{ticketIDs:selected})}>确认保留车票<Check size={16}/></ActionButton></div>}><p>完成加票面分，未完成扣同额分。保留后不能丢弃。</p><p>可先关闭查看地图，再点顶部自己的玩家卡片继续选票。已选车票会保留。</p><div className="tr-ticket-options">{self.pendingTickets.map(t => <button type="button" className="tr-ticket-card" key={t.id} aria-pressed={selected.includes(t.id)} onClick={() => onSelect(t.id)}><Ticket size={22}/><span>{CITY[t.a].name}<small>至</small>{CITY[t.b].name}</span><b>{t.points}<small>分</small></b>{selected.includes(t.id)&&<Check size={20}/>}</button>)}</div>{session.feedback&&<Feedback error>{session.feedback}</Feedback>}</Dialog>;
}
export function Play({ session, data, onLeave, onStartNextMatch, startNextMatchPending }: { session: TicketToRideSession; data: GameSnapshot; onLeave: () => void; onStartNextMatch: () => void; startNextMatchPending: boolean }) {
 const {isMobile}=useMobileViewport(); const [panel,setPanel]=useState<'draw'|'routes'|'new-tickets'|'owned-tickets'|'history'|'help'>(); const [selected,setSelected]=useState<string>(); const [color,setColor]=useState<Color>('red'); const [wild,setWild]=useState(0); const [filter,setFilter]=useState<string|null>(null); const [ticket,setTicket]=useState<string>(); const [focusVersion,setFocusVersion]=useState(0); const [review,setReview]=useState(false); const [clock,setClock]=useState(Date.now);
 const d=data.roomData,self=data.self!,enabled=session.connection.status==='connected'&&!session.pending,active=enabled&&d.currentPlayer===data.playerId;
 // A sync/reconnect changes phaseVersion, but does not start a new ticket offer.
 const ticketTaskKey=self.pendingTickets.length>0?JSON.stringify([data.matchID,data.playerId,d.turnNumber,self.minKeep,self.pendingTickets.map(t=>t.id).sort()]):undefined;
 const [ticketDraft,setTicketDraft]=useState({taskKey:ticketTaskKey,open:true,selected:[] as string[]});
 if(ticketDraft.taskKey!==ticketTaskKey)setTicketDraft({taskKey:ticketTaskKey,open:true,selected:[]});
 useEffect(()=>{setSelected(undefined);setPanel(value=>value==='owned-tickets'&&self.pendingTickets.length===0?value:undefined)},[d.phaseVersion,session.connection.status,self.pendingTickets.length]);
 useEffect(()=>{if(d.gameStatus==='end')setPanel(undefined)},[d.gameStatus]);
 useEffect(()=>{const timer=setInterval(()=>setClock(Date.now()),1000);return()=>clearInterval(timer)},[]);
 const seconds=d.turnDeadline?Math.max(0,Math.ceil((Date.parse(d.turnDeadline)-clock)/1000)):0;
 const r=selected?ROUTE[selected]:undefined;
 const choose=(id:string)=>{const route=ROUTE[id]; if (!route) return; let c:Color=route.color==='gray'?'red':route.color; if(route.color==='gray')c=COLORS.slice(0,8).sort((a,b)=>self.hand[COLORS.indexOf(b)]-self.hand[COLORS.indexOf(a)])[0]; setColor(c);setWild(Math.max(0,route.len-self.hand[COLORS.indexOf(c)]));setSelected(id);setPanel(undefined)};
 const canPay=!!r&&active&&d.gameStatus==='turn'&&self.legalRoutes.includes(r.id)&&wild>=0&&wild<=r.len&&self.hand[8]>=wild&&self.hand[COLORS.indexOf(color)]>=r.len-wild;
 if(d.gameStatus==='end'&&!review)return <Results data={data} enabled={enabled} rematchPending={startNextMatchPending} onExit={onLeave} onReview={()=>setReview(true)} onRematch={onStartNextMatch}/>;
 const market=<div className="tr-market"><p>{d.gameStatus==='draw'?'还可抽 1 张，第二张不能拿明牌机车。':'抽两张普通牌，或拿一张明牌机车。'}</p><div>{d.market.map((c,i)=><TrainCard key={`${i}:${c}`} color={COLORS[c]} disabled={!active||!['turn','draw'].includes(d.gameStatus)||d.gameStatus==='draw'&&c===8} onClick={()=>session.submit('game_draw_train',{index:i,color:COLORS[c]})}/>)}</div><ActionButton disabled={!active||!['turn','draw'].includes(d.gameStatus)||d.deckCount+d.discardCount===0} onClick={()=>session.submit('game_draw_train',{index:-1})}><TrainFront size={18}/>从暗牌堆抽 1 张</ActionButton><small>暗抽到机车仍只算 1 张 · 剩余 {d.deckCount} 张</small></div>;
 const closePanel = () => setPanel(panel==='owned-tickets'&&d.gameStatus==='draw'?'draw':undefined);
 const focusTicket = (id: string) => { setTicket(id); setFocusVersion(value=>value+1); setFilter(null); setPanel(d.gameStatus==='draw'?'draw':undefined); };
 const closeTicketChoice = () => { setTicketDraft(value=>({...value,open:false}));setPanel(undefined); };
 const openTickets = () => { if(ticketTaskKey){setPanel(undefined);setTicketDraft(value=>({...value,open:true}));}else setPanel('owned-tickets'); };
 const selectPendingTicket = (id: string) => { setTicketDraft(value=>({...value,selected:value.selected.includes(id)?value.selected.filter(ticketID=>ticketID!==id):[...value.selected,id]}));setTicket(id);setFocusVersion(value=>value+1);setFilter(null); };
 const selfIndex = d.playerOrder.indexOf(data.playerId);
 const playerOrder = isMobile&&selfIndex>0 ? [...d.playerOrder.slice(selfIndex),...d.playerOrder.slice(0,selfIndex)] : d.playerOrder;
 const actions = <nav className={`tr-main-actions ${isMobile&&d.gameStatus==='end'?'tr-ended-actions':''}`} aria-label="对局行动">{(!isMobile||d.gameStatus!=='end')&&<>
   <ActionButton variant={d.gameStatus==='draw'?'primary':'secondary'} disabled={!active||!['turn','draw'].includes(d.gameStatus)} onClick={()=>setPanel('draw')}>{d.gameStatus==='draw'?'继续抽牌':'抽火车牌'}</ActionButton>
   <ActionButton disabled={!active||d.gameStatus!=='turn'} onClick={()=>setPanel('routes')}>修建铁路</ActionButton>
   <ActionButton disabled={!active||d.gameStatus!=='turn'||d.ticketDeckCount===0} onClick={()=>setPanel('new-tickets')}>领取新票</ActionButton>
 </>}{isMobile&&d.gameStatus==='end'&&<ActionButton onClick={()=>setReview(false)}>返回结算</ActionButton>}</nav>;
 const ticketList = <div className="tr-owned-ticket-list">{self.tickets.map(t=><button className="tr-ticket-card" type="button" key={t.id} aria-pressed={ticket===t.id} aria-label={`${CITY[t.a].name}至${CITY[t.b].name}，${t.points}分，${t.complete?'已连通':'未连通'}`} onClick={()=>focusTicket(t.id)}><span>{CITY[t.a].name} — {CITY[t.b].name}<small>{t.complete?'已连通':'点击定位目的地'}</small></span><b>{t.points}<small>分</small></b></button>)}</div>;
 const ownTickets = <div className="tr-own-tickets"><h3><GameIconLabel icon={<Ticket size={16}/>}>我的票夹</GameIconLabel></h3>{ticketList}</div>;
 const hand=<section className="tr-hand"><header><b>你的火车牌</b><small>点击牌色筛选铁路</small></header><div tabIndex={0} role="group" aria-label="火车牌列表" data-game-scroll-region="x">{COLORS.map((c,i)=><TrainCard color={c} count={self.hand[i]} selected={filter===c} key={c} onClick={()=>{setFilter(v=>v===c?null:c);setTicket(undefined)}}/>)}</div></section>;
 return <GameMatchViewport variant="board-with-sidebar" topbar={<GameMatchTopbar onBack={onLeave} backLabel="离开铁路对局" kicker="TICKET TO RIDE · 房间号" title={data.roomID} status={<span role="timer">{seconds}s</span>} actions={[{ id: 'activity', label: '旅程动态', icon: <History size={18}/>, onAction: () => setPanel('history') }, { id: 'rules', label: '玩法速查', icon: <BookOpen size={18}/>, onAction: () => setPanel('help') }]} />}><div className="tr-play" data-game-play-content data-game-match-flow="column">
  <div className="tr-players" data-game-match-peer tabIndex={0} role="region" aria-label="玩家列表" data-game-scroll-region="x">{playerOrder.map(id=><PlayerCard key={id} player={d.players[id]} stats={data.playerData[id]} name={playerName(id,d.players)} own={id===data.playerId} current={id===d.currentPlayer} mobile={isMobile} ticketCount={self.tickets.length} ticketSelectionMinimum={ticketTaskKey?self.minKeep:undefined} onOpenTickets={openTickets}/>)}</div>
  <div className="tr-phase" data-game-match-body><span>{d.currentPlayer===data.playerId?'你的回合':playerName(d.currentPlayer,d.players)} · {phases[d.gameStatus]}</span>{d.finalRemaining>0&&<strong>最后一轮 · 剩 {d.finalRemaining} 手</strong>}{session.feedback&&<Feedback error>{session.feedback}</Feedback>}</div>
  <GameMatchLayout variant="board-with-sidebar" preserve><div className="tr-play-workspace" data-game-match-body><main className="tr-board-column" data-game-match-group data-game-layout-region="board" data-game-region-priority="essential"><Board game={mapGame(data)} selected={selected} ticket={[...self.tickets,...self.pendingTickets].find(t=>t.id===ticket)} focusVersion={focusVersion} onClearTicket={()=>setTicket(undefined)} filter={filter} onSelect={d.gameStatus==='turn'&&active?route=>choose(route.id):undefined}/>{hand}{isMobile&&actions}</main>
   {!isMobile&&<aside className="tr-play-aside" data-game-layout-region="sidebar" data-game-region-priority="secondary" data-game-region-label="行动与车票"><section><small>YOUR NEXT MOVE</small><h2>{d.gameStatus==='end'?'旅程已抵达终点。':active?'这一手，往哪里走？':`${playerName(d.currentPlayer,d.players)}正在行动。`}</h2>{actions}{d.gameStatus==='end'&&<ActionButton onClick={()=>setReview(false)}>返回结算</ActionButton>}{self.canPass&&<ActionButton disabled={!active} onClick={()=>session.submit('game_pass')}>无可用行动，跳过</ActionButton>}</section><section>{market}</section>{ownTickets}</aside>}
  </div></GameMatchLayout>
  {isMobile&&self.canPass&&<ActionButton disabled={!active} onClick={()=>session.submit('game_pass')}>无可用行动，跳过</ActionButton>}
  {ticketTaskKey&&ticketDraft.open&&<TicketsChoice data={data} session={session} selected={ticketDraft.selected} onSelect={selectPendingTicket} onClose={closeTicketChoice}/>}
  {r&&<Dialog title={`${CITY[r.a].name} — ${CITY[r.b].name}`} eyebrow="PREVIEW YOUR ROUTE" onClose={()=>setSelected(undefined)} footer={<><ActionButton onClick={()=>setSelected(undefined)}>取消预览</ActionButton><ActionButton variant="primary" disabled={!canPay} onClick={()=>session.submit('game_claim_route',{routeID:r.id,color,wild})}>确认修建铁路<Check size={16}/></ActionButton></>}><p>{r.len} 张同色套组 · {r.len} 节车厢 · +{ROUTE_POINTS[r.len]} 线路分</p>{!self.legalRoutes.includes(r.id)&&<Feedback>这段铁路当前不可修建：可能已被占领、受到双线路限制，或手牌与车厢不足。</Feedback>}<label className="tr-payment">支付牌色<GameSelect label="支付牌色" value={color} align="end" onChange={value=>{const c=value as Color;setColor(c);setWild(Math.max(0,r.len-self.hand[COLORS.indexOf(c)]))}} options={COLORS.slice(0,8).filter(c=>r.color==='gray'||c===r.color).map(c=>({value:c,label:`${COLOR_INFO[c].name} · 持有 ${self.hand[COLORS.indexOf(c)]} 张`}))}/></label><label className="tr-payment">使用万能机车<GameSelect label="使用万能机车" value={String(wild)} align="end" onChange={value=>setWild(Number(value))} options={Array.from({length:Math.min(r.len,self.hand[8])+1},(_,n)=>({value:String(n),label:`${n} 张`}))}/></label><div className="tr-payment-summary"><span>{COLOR_INFO[color].name} {self.hand[COLORS.indexOf(color)]} → {self.hand[COLORS.indexOf(color)]-(r.len-wild)}</span><span>机车 {self.hand[8]} → {self.hand[8]-wild}</span><span>车厢 {data.playerData[data.playerId]?.trains} → {(data.playerData[data.playerId]?.trains??0)-r.len}</span></div><p>预览不扣牌；确认后才修建整段铁路。</p></Dialog>}
  {panel&&(!ticketTaskKey||!ticketDraft.open&&(panel==='history'||panel==='help'))&&<Dialog title={panel==='draw'?'收集下一程的火车牌。':panel==='routes'?'查看可修建线路':panel==='owned-tickets'?'我的票夹':panel==='new-tickets'?'领取新目的地票':panel==='history'?'旅程动态':'玩法速查'} onClose={closePanel} footer={panel==='new-tickets'&&d.gameStatus==='turn'&&<ActionButton variant="primary" disabled={!active||d.ticketDeckCount===0} onClick={()=>session.submit('game_draw_tickets')}>揭示新票 · 至少保留 1 张</ActionButton>}>
   {panel==='draw'&&market}{panel==='owned-tickets'&&<><p>{d.gameStatus==='draw'?'查看不消耗行动，关闭后继续抽取剩余一张。':'点击车票，在地图查看目的地与规划线路。'}</p>{ticketList}{self.tickets.length===0&&<p>初始车票正在发放。</p>}</>}{panel==='new-tickets'&&<><p>本次最多揭示 {Math.min(3,d.ticketDeckCount)} 张新票，至少保留 1 张。揭示后不能取消，未完成的车票会扣分。</p></>}
   {panel==='routes'&&<div className="tr-route-list">{self.legalRoutes.length?self.legalRoutes.map(id=>{const route=ROUTE[id];return <button type="button" key={id} onClick={()=>choose(id)}><span>{CITY[route.a].name} — {CITY[route.b].name}</span><small>{route.color==='gray'?'任一同色套组':COLOR_INFO[route.color].name} · {route.len} 节 · +{ROUTE_POINTS[route.len]} 分</small></button>}):<p>目前没有可支付的线路。收集更多同色牌，或检查剩余车厢。</p>}</div>}
   {panel==='history'&&d.activityLog.slice().reverse().map(a=><p className="tr-log-row" key={a.id}>{playerName(a.playerID,d.players)} · {a.message}</p>)}
   {panel==='help'&&<><p>每手三选一：抽火车牌、修建一段铁路、领取新目的地票。</p><p>明牌机车只能第一张拿取且占满抽牌行动。暗抽机车只算一张。</p><p>灰色线路仍需同色套组；2–3 人一组双线路只能占领一条，任何人数同一玩家不能占领两条。</p><p>总分 = 线路分 + 完成票分 − 未完成票分 + 最长连续铁路奖励（10 分）。</p><p>剩 0–2 节车厢触发最后一轮，每人（含触发者）再行动一次。</p><div className="tr-score-table">{[1,2,3,4,5,6].map((n,i)=><span key={n}><b>{n} 节</b><small>{ROUTE_POINTS[i+1]} 分</small></span>)}</div></>}
  </Dialog>}
 </div></GameMatchViewport>;
}
