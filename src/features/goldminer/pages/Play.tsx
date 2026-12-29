import { GameMatchTopbar } from '@/components/GameUI/GameMatchTopbar';
import { GameFinalResult, GameFinalResultStandings, GameFinalResultActions } from "@/components/GameUI/GameFinalResult";
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Gem, Flame } from 'lucide-react';
import { GameMatchViewport, GameBoardActionLayout, GameActionPanel } from '@/components/GameUI/GameUI';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { Dialog, Avatar } from '../components/Shell';
import type { HookController } from '../model/prediction';
import { Board } from '../components/Board';
import { nameOf, type GameSnapshot } from '../model/session';
import type { MinerSession } from '../hooks/session';
import dynamite from '../assets/shop-icons/dynamite-up.png';
import strength from '../assets/shop-icons/strength-potion-up.png';
import clover from '../assets/shop-icons/lucky-clover-up.png';
import book from '../assets/shop-icons/rock-book-up.png';
import polish from '../assets/shop-icons/diamond-polish-up.png';
const icons: Record<string, string> = { dynamite, strength, clover, rock: book, diamond: polish };
export function Play({ data, session, onLeave, onRestart, restartPending }: {
    data: GameSnapshot;
    session: MinerSession;
    onLeave: () => void;
    onRestart: () => void;
    restartPending: boolean;
}) {
    const d = data.roomData, self = d.miners[data.playerId];
    const domain = useRef<HTMLDivElement>(null);
    const [domainBudget,setDomainBudget]=useState<number>();
    useLayoutEffect(()=>{const node=domain.current;if(!node)return;const measure=()=>{const mobile=window.matchMedia('(max-width:767px)').matches;const boardWidth=Math.max(0,Math.min(962,node.clientWidth-(mobile?0:352)));const mineHeight=(boardWidth-2)/1.6+46;const action=window.innerHeight<=640?108:112;const scores=d.playerOrder.length>1?50+Math.ceil(d.playerOrder.length/2)*48+14:0;const budget=mobile?mineHeight+scores+action+8:mineHeight;setDomainBudget(previous=>previous!=null&&Math.abs(previous-budget)<.5?previous:budget)};const observer=new ResizeObserver(measure);observer.observe(node);measure();return()=>observer.disconnect()},[d.playerOrder.length]);
    const [visualPhase,setVisualPhase]=useState(self.hook.phase);
    const [panel, setPanel] = useState('');
    const [review, setReview] = useState(false);
    const connected = session.connection.status === 'connected', enabled = connected && !session.pending;
    const hookController=useRef<HookController>();
    useEffect(()=>{if(!session.pending&&session.feedback)hookController.current?.cancel()},[session.pending,session.feedback]);
    const active = d.gameStatus === 'play' && !self.eliminated;
    const drop = () => {const aim=hookController.current?.drop();if(d.rules.instantHooks&&!aim)return;if(!session.submit('game_drop',aim??{}))hookController.current?.cancel();}, blast = () => session.submit('game_dynamite');
    useEffect(() => { const key = (e: KeyboardEvent) => { if (e.defaultPrevented || e.repeat || !enabled || !active || (e.target as HTMLElement).closest('input,select,textarea,button,a,[role=dialog],dialog'))
        return; if ((e.key === 'ArrowDown' || e.code === 'Space') && self.hook.phase === 'swing' && visualPhase==='swing') {
        e.preventDefault();
        drop();
    }
    else if (e.key === 'ArrowUp' && self.hook.itemID > 0 && self.dynamite > 0) {
        e.preventDefault();
        blast();
    } }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); });
    if (d.gameStatus === 'end' && data.result && !review) {
        const result = data.result;
        return <GameFinalResult variant="quiet" className="gm-final" heading="矿场成绩" mobileInset="self" hero={<><Gem size={44}/><h1>{result.winnerIDs.includes(data.playerId) ? '满载而归！' : result.winnerIDs.length ? '本次采矿结束' : '未达到目标'}</h1><p>累计现金 ${self.money} · 完成 {d.roundResults.length} 回合</p></>} standings={<GameFinalResultStandings title="矿友成绩" players={d.playerOrder.map(id => ({ id, name: nameOf(id, d.players), avatar: <Avatar name={nameOf(id, d.players)} avatar={d.players[id].avatar} ai={d.players[id].ai}/>, detail: `累计现金 $${d.miners[id].money}`, self: id === data.playerId, rank: result.ranks[id], value: d.miners[id].money, unit: "现金", winner: result.winnerIDs.includes(id), badge: d.miners[id].eliminated ? `第${d.miners[id].eliminatedRound}回合出局` : `第${result.ranks[id]}名` }))}/>} summary={<div className="gm-rounds">{d.roundResults.map(r => <article key={r.round}><h3>第{r.round}回合 · 目标 ${r.target}</h3><p>本回合入账 ${r.earned[data.playerId] ?? 0} · 回合结束现金 ${r.money[data.playerId] ?? 0}</p></article>)}</div>} actions={<GameFinalResultActions variant="quiet" mode="live" share={{ gameType: 'goldminer', matchID: data.matchID }} onViewBoard={() => setReview(true)} viewBoardLabel="回看矿场" onLeave={onLeave} canRestart={data.ownerID === data.playerId} onRestart={onRestart} restartPending={restartPending} restartDisabled={!connected}/>}/>;
    }
    const team = Object.values(d.miners).reduce((a, p) => a + p.money, 0), value = d.mode === 'cooperative' ? team : self.money;
    const sharedWallet=d.mode==='cooperative'&&d.rules.cooperativeSharedWallet===true;
    const shoppingMoney=sharedWallet?team:self.money;
    const status = !connected ? '连接中断 · 当前只读' : self.eliminated ? '你已出局 · 可继续观看' : d.gameStatus === 'waiting' ? '即将开工' : d.gameStatus === 'shop' ? '回合结束，准备下一回合' : d.gameStatus === 'end' ? '本场已结束' : visualPhase==='deposit'?'正在卸下矿物':visualPhase==='settle'?'正在恢复摆动':visualPhase === 'swing' ? '瞄准了，就下钩' : visualPhase === 'extend' ? '钩子正在伸出' : '正在回收';
    const miners = <div className="gm-miners">{d.playerOrder.map(id => <div key={id}><Avatar name={nameOf(id, d.players)} avatar={d.players[id].avatar} ai={d.players[id].ai} size={28}/><span>{nameOf(id, d.players)}{id === data.playerId ? ' · 你' : ''}<small>{d.miners[id].eliminated ? '已出局' : d.players[id].online ? '采矿中' : '离线'}{d.players[id].ai ? ' · AI' : ''}</small></span><strong>${d.miners[id].money}</strong></div>)}</div>;
    return <GameMatchViewport variant="board-with-sidebar" topbar={<GameMatchTopbar onBack={onLeave} backLabel="离开矿场" kicker="GOLD MINER · 房间号" title={data.roomID} deadline={d.gameStatus !== 'end' && d.playerOrder.length>1 ? d.turnDeadline : undefined} actions={[{ id: 'rules', label: '采矿规则', onAction: () => setPanel('rules') }, { id: 'activity', label: '矿友与记录', onAction: () => setPanel('activity') }]}/>}><div className="gm-match" data-game-play-content><div className="gm-status"><span>第 {d.round || 1} / {d.totalRounds} 回合 · {d.roundName}</span><strong>{d.mode === 'cooperative' ? '合作采矿' : '限时对抗'}</strong></div><div className="gm-domain" ref={domain} style={{maxHeight:domainBudget}}><GameBoardActionLayout label="矿场与采矿操作" variant="sidebar" actionBudget={{ normal: 112, compact: 108 }} board={<Board data={d} self={data.playerId} controller={hookController} onPhase={setVisualPhase} readonly={!connected || d.gameStatus !== 'play'}/>} actions={<GameActionPanel name="goldminer-action-details" label="采矿行动" className="gm-actions" primary={<div className="gm-primary">{d.gameStatus === 'end' ? <ActionButton onClick={() => setReview(false)}>返回成绩</ActionButton> : d.gameStatus === 'shop' ? <><ActionButton onClick={() => setPanel('shop')} disabled={self.eliminated || !enabled || self.shopReady}>购买道具</ActionButton><ActionButton variant="primary" disabled={!enabled || self.eliminated || self.shopReady} onClick={() => session.submit('game_shop_ready')}>{self.shopReady ? '等待矿友' : '准备下一回合'}</ActionButton></> : <><ActionButton variant="primary" disabled={!enabled || !active || self.hook.phase !== 'swing' || visualPhase!=='swing'} onClick={drop}><Gem size={18}/>{session.pending?.type === 'game_drop' ? '下钩中…' : '下钩'}</ActionButton><ActionButton disabled={!enabled || !active || self.dynamite <= 0 || self.hook.itemID === 0} onClick={blast}><Flame size={18}/>炸药 ×{self.dynamite}</ActionButton></>}</div>}><h2 role="status">{status}</h2><p>{d.gameStatus === 'shop' ? '购物会扣除累计资金，增益在下一回合生效。' : `本回合入账 $${self.roundEarned} · 尚差 $${Math.max(0, d.target - value)}`}</p>{session.feedback && <p className="gm-feedback" role="alert">{session.feedback}</p>}{miners}</GameActionPanel>}/></div></div>
 {panel === 'shop' && <Dialog title="矿场商店" onClose={() => setPanel('')} footer={<ActionButton variant="primary" onClick={() => setPanel('')}>返回矿场</ActionButton>}><p>{sharedWallet?'团队资金':'可用现金'} ${shoppingMoney} · {sharedWallet?'从团队资金扣款，道具由购买者使用':'购买后扣除个人余额'}</p><div className="gm-shop">{d.shop.map(item => <article key={item.id}><img src={icons[item.id]} alt=""/><h3>{item.name} · ${item.price}</h3><p>{item.description}</p><ActionButton disabled={!enabled || d.gameStatus !== 'shop' || self.shopReady || self.eliminated || shoppingMoney < item.price || item.id !== 'dynamite' && self.nextBuffs[item.id]} onClick={() => session.submit('game_buy', { item: item.id })}>{self.nextBuffs[item.id] ? '已购买' : '购买'}</ActionButton></article>)}</div></Dialog>}
 {panel === 'rules' && <Dialog title="采矿规则" onClose={() => setPanel('')}><div className="gm-guide-list"><p>所有人同时挖矿，自动摆钩，点击下钩；PC 可按空格或方向下键。拉回井口才入账，到点未收回不计分。</p><p>合作汇总当前现金达标；对抗按个人现金达标，未达标者永久出局，仅剩一人时结束。</p><p>物品先到先得；同一逻辑时刻命中按固定席位顺序裁定。机位固定，每回合刷新矿图。</p><p>PC 方向上键使用炸药，放弃自己钩上的物品。地图TNT会引爆附近矿物，注意避开。</p><p>合作购物扣除团队资金，道具由购买者使用；对抗购物扣除个人现金。断线后计时继续，重连以服务端状态为准。</p></div></Dialog>}
 {panel === 'activity' && <Dialog title="矿友与采矿记录" onClose={() => setPanel('')}><div className="gm-player-dialog">{miners}</div><div className="gm-rounds">{d.activityLog.slice().reverse().map(ev => <p key={ev.id}>{ev.playerID ? nameOf(ev.playerID, d.players) : '矿场'} · {({ income: '回收入账', grab: '抓住矿物', drop: '下钩', purchase: '购买道具', 'round-start': '回合开始', 'round-end': '回合结束', dynamite: '使用炸药', explosion: '矿场爆炸', ready: '钩子收回', miss: '空钩回收', 'match-end': '采矿结束' } as Record<string, string>)[ev.kind] ?? ev.kind}{ev.kind === 'income' ? ` $${ev.value}` : ''}</p>)}</div></Dialog>}</GameMatchViewport>;
}
