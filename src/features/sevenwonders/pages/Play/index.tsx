import { useState } from 'react';
import { BookOpen, Coins, Cog, Settings2, Shield, ZoomIn, Scan, ChevronRight } from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { Feedback } from '@/components/GameUI/Panel';
import { GameMatchViewport } from '@/components/GameUI/GameMatchViewport';
import { GameMatchTopbar } from '@/components/GameUI/GameMatchTopbar';
import { GameActionPanel, GameBoardActionLayout } from '@/components/GameUI/GameBoardActionLayout';
import { useMobileViewport } from '@/features/game-core/hooks/useMobileViewport';
import type { SevenWondersSession } from '../../hooks/useSevenWondersSession';
import type { CommandType, GameSnapshot } from '../../model/session';
import { playerName } from '../../model/session';
import { buildings, tokens, wonders } from '../../model/catalog';
import { phaseNames } from '../../model/types';
import { PlayerAvatar } from '../../components/AppShell';
import { Cost, TokenIcon, WonderCard } from '../../components/Artwork';
import { Board } from '../../components/Board';
import { Dialog } from '../../components/Dialog';
import { Decision, type BuildingMode } from '../../components/Decision';
import { Resources, ResourceDetails } from '../../components/Resources';
import { CityPanel } from '../../components/CityPanel';
import { Results } from '../Results';
const ACTION_BUDGET = { normal: 232, compact: 128 };
export function Play({ session, data, onLeave, onStartNextMatch, startNextMatchPending, externalFeedback }: {
 session: SevenWondersSession; data: GameSnapshot; onLeave: () => void; onStartNextMatch: () => void; startNextMatchPending: boolean; externalFeedback?: string;
}) {
 const { isMobile } = useMobileViewport();
 const r = data.roomData; const me = data.playerData[data.playerId];
 const enabled = session.connection.status === 'connected' && !session.pending;
 const turn = r.currentPlayer === data.playerId;
 const [choice, setChoice] = useState({ turn: r.turnNumber, card: '', mode: 'build' as BuildingMode, wonder: '', target: '' });
 const [panel, setPanel] = useState<'decision' | 'resources' | 'rules' | 'activity' | 'tools'>();
 const [cityID, setCityID] = useState('');
 const [showResults, setShowResults] = useState(true);
 const [zoomed, setZoomed] = useState(false);
 const [group, setGroup] = useState({ turn: r.turnNumber, index: 0 });
 const current = choice.turn === r.turnNumber ? choice : { ...choice, card: '', wonder: '', target: '' };
 const option = r.legalMoves.find(move => move.cardID === current.card && move.mode === current.mode && (current.mode !== 'wonder' || move.wonderID === current.wonder));
 const available = r.board.filter(slot => !slot.removed && slot.faceUp && slot.covers.every(index => r.board[index]?.removed));
 const groups = Math.max(1, Math.ceil(available.length / 3));
 const pageIndex = group.turn === r.turnNumber ? Math.min(group.index, groups - 1) : 0;
 const candidates = available.slice(pageIndex * 3, pageIndex * 3 + 3);
 const setCard = (id: string) => { if (session.pending) return; setChoice({ turn: r.turnNumber, card: id, mode: 'build', wonder: '', target: '' }); if (isMobile) setPanel('decision'); };
 const setMode = (mode: BuildingMode) => setChoice({ ...current, turn: r.turnNumber, mode });
 const setWonder = (wonder: string) => setChoice({ ...current, turn: r.turnNumber, wonder });
 const setTarget = (target: string) => setChoice({ ...current, turn: r.turnNumber, target });
 const cancel = () => { setChoice({ ...current, card: '', wonder: '', target: '' }); setPanel(undefined); };
 const submit = (type: CommandType, payload: Record<string, unknown>) => { if (session.submit(type, { ...payload, turnNumber: r.turnNumber })) cancel(); };
 if (r.gameStatus === 'end' && showResults) return <Results data={data} onExit={onLeave} onReview={() => setShowResults(false)} onRematch={onStartNextMatch} enabled={enabled} rematchPending={startNextMatchPending} />;
 const drafting = r.gameStatus === 'draft_wonders' || r.gameStatus === 'waiting';
 const confirmBuilding = <ActionButton variant="primary" disabled={!enabled || !turn || !option?.affordable} onClick={() => submit('game_play_building', { cardID: current.card, mode: current.mode, ...(current.mode === 'wonder' ? { wonderID: current.wonder } : {}) })}>{current.mode === 'discard' ? `确认弃牌 · 获得 ${option?.gain ?? 0} 金币` : current.mode === 'wonder' ? `修建奇迹 · 支付 ${option?.quote.total ?? 0}` : `确认建造 · 支付 ${option?.quote.total ?? 0}`}</ActionButton>;
 const decision = current.card && me && <Decision cardID={current.card} age={r.age} city={me} mode={current.mode} wonderID={current.wonder} option={option} wonderCount={r.builtWonderCount} onMode={setMode} onWonder={setWonder} readonly={!turn || !enabled} />;
 const feedback = <>{session.feedback && <Feedback error>{session.feedback}</Feedback>}{externalFeedback && <Feedback error>{externalFeedback}</Feedback>}{session.connection.status !== 'connected' && <Feedback>正在恢复连接，当前牌桌保持只读。</Feedback>}</>;
 let actionBody;
 let primary;
 if (drafting) {
  actionBody = <div className="sw-draft"><h2>挑选你的四座奇迹</h2><p>每组按 1–2–1 分配，第二组交换先选者。</p><div className="sw-draft-grid">{r.draftPool.map(id => <button type="button" key={id} aria-label={`选择${wonders[id].name}`} aria-pressed={current.target === id} disabled={!enabled || !turn} onClick={() => setTarget(id)}><WonderCard wonder={wonders[id]} /><Cost cost={wonders[id].cost} /></button>)}</div></div>;
  primary = <ActionButton variant="primary" disabled={!enabled || !turn || !r.draftPool.includes(current.target)} onClick={() => submit('game_draft_wonder', { wonderID: current.target })}>{session.pending ? '正在提交…' : turn ? `确认选择${wonders[current.target]?.name ?? '奇迹'}` : '等待对方选择'}</ActionButton>;
 } else if (r.gameStatus === 'choose_progress') {
  actionBody = <div className="sw-forced-options"><h2>选择进步标记</h2>{!r.pendingOptions.length && <p>等待对方完成选择。</p>}{r.pendingOptions.map(id => <button type="button" key={id} aria-label={`选择进步${tokens[id]?.name}`} aria-pressed={current.target === id} onClick={() => setTarget(id)} disabled={!!session.pending}><span className="sw-medallion"><TokenIcon id={id} /></span><span><b>{tokens[id]?.name}</b><small>{tokens[id]?.description}</small></span></button>)}</div>;
  primary = <ActionButton variant="primary" disabled={!enabled || !turn || !r.pendingOptions.includes(current.target)} onClick={() => submit('game_choose_progress', { tokenID: current.target })}>领取{tokens[current.target]?.name ?? '进步标记'}</ActionButton>;
 } else if (r.gameStatus === 'resolve_wonder') {
  actionBody = <div className="sw-forced-options"><h2>完成奇迹效果</h2>{r.pendingOptions.map(id => <button type="button" key={id} aria-pressed={current.target === id} disabled={!!session.pending} onClick={() => setTarget(id)}>{buildings[id]?.name}</button>)}{!r.pendingOptions.length && <p>等待对方处理奇迹效果。</p>}</div>;
  primary = <ActionButton variant="primary" disabled={!enabled || !turn || !r.pendingOptions.includes(current.target)} onClick={() => submit('game_resolve_wonder', { cardID: current.target })}>确认目标建筑</ActionButton>;
 } else if (r.gameStatus === 'choose_starter') {
  actionBody = <div className="sw-forced-options"><h2>决定下个时代的先手</h2>{r.playerOrder.map(id => <button type="button" key={id} aria-pressed={current.target === id} onClick={() => setTarget(id)} disabled={!!session.pending}>{id === data.playerId ? '我先行动' : '对方先行动'}</button>)}</div>;
  primary = <ActionButton variant="primary" disabled={!enabled || !turn || !r.playerOrder.includes(current.target)} onClick={() => submit('game_choose_starter', { playerID: current.target })}>确认先手</ActionButton>;
 } else if (r.gameStatus === 'end') {
  actionBody = <p>牌桌保持只读，可以查看双方文明与对局记录。</p>;
  primary = <ActionButton onClick={() => setShowResults(true)}>查看对局结算</ActionButton>;
 } else {
  actionBody = !isMobile && decision ? decision : <div className="sw-pick-actions"><div className="sw-candidate-row" aria-label="可取建筑">{candidates.map((slot, index) => <button type="button" key={slot.cardID} aria-label={`选择候选 ${String.fromCharCode(65 + pageIndex * 3 + index)}：${buildings[slot.cardID]?.name}`} aria-pressed={current.card === slot.cardID} disabled={!!session.pending} onClick={() => setCard(slot.cardID)}><b>{String.fromCharCode(65 + pageIndex * 3 + index)}</b><span>{buildings[slot.cardID]?.name}</span></button>)}{groups > 1 && <button type="button" className="sw-next-candidates" aria-label="下一组可取建筑" onClick={() => setGroup({ turn: r.turnNumber, index: (pageIndex + 1) % groups })}><ChevronRight size={18} /></button>}</div><div className="sw-action-secondary"><p>{turn ? '选择可取牌，预览费用后确认用途。' : `${playerName(r.currentPlayer, r.players)}正在行动，可查看双方文明。`}</p><div className="sw-progress-list" aria-label="可见进步标记">{r.progressTokens.map(id => <span key={id}>{tokens[id]?.name}</span>)}</div><button type="button" className="sw-city-link" onClick={() => setCityID(data.playerId)}>查看我的奇迹与建筑</button></div></div>;
  primary = isMobile ? <ActionButton variant="primary" disabled={!!session.pending || !current.card} onClick={() => setPanel('decision')}>{session.pending ? '正在提交…' : current.card ? `查看${buildings[current.card]?.name}详情` : turn ? '请选择一张可取建筑' : '等待对方行动'}</ActionButton> : confirmBuilding;
 }
 const actions = <GameActionPanel name="sevenwonders-action-details" label={drafting ? '奇迹选秀' : '当前行动'} className="sw-action-panel" primary={primary}>{feedback}{actionBody}</GameActionPanel>;
 return <GameMatchViewport variant="table" topbar={<GameMatchTopbar onBack={onLeave} backLabel="离开当前牌桌" kicker="7 WONDERS DUEL · 房间号" title={data.roomID} deadline={r.gameStatus === 'end' ? undefined : r.turnDeadline} actions={[{ id: 'rules', label: '玩法速查', icon: <BookOpen size={22} />, onAction: () => setPanel('rules') }, { id: 'settings', label: '牌阵与记录', icon: <Settings2 size={22} />, onAction: () => setPanel('tools') }]} />}>
  <div className={`sw-play ${drafting ? 'sw-play-draft' : ''}`} data-game-play-content>
   <div className="sw-player-strip">{r.playerOrder.map(id => { const city = data.playerData[id]; return <button type="button" key={id} className={id === r.currentPlayer ? 'sw-current' : ''} aria-label={`查看${playerName(id, r.players)}的文明`} onClick={() => setCityID(id)}><PlayerAvatar name={playerName(id, r.players)} avatar={r.players[id]?.avatar} ai={r.players[id]?.ai} size={28} /><span className="sw-player-identity"><b>{playerName(id, r.players)}{id === data.playerId && ' · 你'}</b></span><span className="sw-player-metrics"><span title="金币"><Coins size={14} /><b>{city?.coins ?? 0}</b></span><span title="预估文明积分"><b>{city?.score ?? 0}</b>分</span><span title="不同科技符号"><Cog size={13} /><b>{new Set(city?.science).size}/6</b></span></span></button>; })}</div>
   {!drafting && <Resources board={me} onDetails={() => setPanel('resources')} />}
   <div className="sw-task" role="status"><span>{r.age > 0 ? `时代 ${['', 'I', 'II', 'III'][r.age]} · ` : ''}{phaseNames[r.gameStatus]}</span><b>{drafting ? `${r.draftStep} / 8 座已选择` : `${r.builtWonderCount} / 7 座奇迹`}</b></div>
   {!drafting && <section className="sw-military" aria-label="军事冲突轨道"><Shield size={16} /><span>军事 {r.military > 0 ? '+' : ''}{r.military}</span><div>{Array.from({ length: 19 }, (_, index) => <i key={index} className={index - 9 === r.military ? 'sw-pawn' : ''} title={`${index - 9}`} />)}</div></section>}
   {drafting ? <div className="sw-draft-stage">{actions}</div> : <GameBoardActionLayout variant="sidebar" actionBudget={ACTION_BUDGET} className="sw-board-action" label="公共牌阵与当前行动" board={<section className="sw-table"><header><h2>公共牌阵</h2><span className="sw-board-tools"><button type="button" aria-label="完整牌阵" aria-pressed={!zoomed} onClick={() => setZoomed(false)}><Scan size={18} /></button><button type="button" aria-label="放大牌阵" aria-pressed={zoomed} onClick={() => setZoomed(true)}><ZoomIn size={18} /></button></span></header><Board slots={r.board} age={r.age} fit zoomed={zoomed} selected={current.card} onSelect={setCard} /></section>} actions={actions} />}
  </div>
  {isMobile && panel === 'decision' && current.card && <Dialog title={buildings[current.card]?.name ?? '建筑详情'} onClose={() => setPanel(undefined)} footer={<><ActionButton onClick={cancel}>取消选择</ActionButton>{confirmBuilding}</>}>{decision}</Dialog>}
  {cityID && <Dialog title={`${playerName(cityID, r.players)}的文明`} wide placement="center" onClose={() => setCityID('')}><CityPanel city={data.playerData[cityID]} /></Dialog>}
  {panel === 'resources' && <Dialog title="我的每回合资源产能" placement="center" onClose={() => setPanel(undefined)}><ResourceDetails board={me} /></Dialog>}
  {panel === 'tools' && <Dialog title="牌阵与记录" placement="center" onClose={() => setPanel(undefined)}><div className="sw-tools-panel"><ActionButton onClick={() => { setZoomed(false); setPanel(undefined); }}><Scan size={18} />完整牌阵</ActionButton><ActionButton onClick={() => { setZoomed(true); setPanel(undefined); }}><ZoomIn size={18} />放大牌阵</ActionButton><ActionButton onClick={() => setPanel('activity')}>查看对局记录</ActionButton><p>放大后在牌阵内部浏览，使用方向键或触摸滚动。</p></div></Dialog>}
  {panel === 'activity' && <Dialog title="对局记录" placement="center" onClose={() => setPanel(undefined)}><ol className="sw-activity">{r.activityLog.map(action => <li key={action.id}><b>{playerName(action.playerID, r.players)}</b><span>{({ build: '建造', discard: '弃牌', wonder: '修建奇迹', game_draft_wonder: '选择奇迹', game_choose_progress: '领取进步', game_resolve_wonder: '处理奇迹效果', game_choose_starter: '决定先手' } as Record<string, string>)[action.kind] ?? '完成行动'} · {buildings[action.cardID]?.name || wonders[action.wonderID]?.name || tokens[action.tokenID]?.name || ''}</span></li>)}</ol></Dialog>}
  {panel === 'rules' && <Dialog title="文明对决 · 玩法速查" placement="center" onClose={() => setPanel(undefined)}><div className="sw-rules"><p>取走未被遮盖的牌，建造建筑、弃牌换币或修建奇迹。</p><p>资源是每回合产能，不会因建造扣除；任选产能每个来源只提供一份资源。</p><p>银行单位报价 = 2 + 对方棕色 / 灰色建筑同类产量。贸易优惠固定为 1 金币。</p><p>弃牌收入 = 2 + 已建黄色建筑数；时代牌修建奇迹时仅作地基。</p><p>军事抵达首都或收集六种不同科技符号立即获胜，否则第三时代结束比较文明总分。</p><p>完整牌阵可查看全局，放大后可在牌阵内部滚动或用方向键浏览。</p></div></Dialog>}
 </GameMatchViewport>;
}
