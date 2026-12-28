import { GameActionPanel, GameBoardActionLayout } from '@/components/GameUI/GameUI';
import { GameMatchLayout } from '@/components/GameUI/GameMatchLayout';
import { GameMatchViewport } from '@/components/GameUI/GameMatchViewport';
import { useEffect, useRef, useState } from 'react';
import { Check, ChevronRight, History, House, Layers3, Route, RotateCcw, Building2, Trophy } from 'lucide-react';
import type { CatanBuildOption } from '@/api/generated/game-platform';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameMatchTopbar } from '@/components/GameUI/GameMatchTopbar';
import { Feedback } from '@/components/GameUI/Panel';
import { useMobileViewport } from '@/features/game-core/hooks/useMobileViewport';
import { PlayerAvatar } from '../../components/AppShell';
import { DiceRoll } from '../../components/DiceRoll';
import { Board } from '../../components/Board';
import { Cost, ResourceIcon } from '../../components/Artwork';
import { Dialog } from '../../components/Dialog';
import { DevelopmentPanel, DiscardPanel } from '../../components/DevelopmentPanel';
import { TradePanel } from '../../components/TradePanel';
import type { CatanSession } from '../../hooks/useCatanSession';
import { playerName, type GameSnapshot } from '../../model/session';
import { buildingCosts, buildingNames, phases, playerColors, resourceColors, resources } from '../../model/types';
import { Results } from '../Results';
import { useCatanPlayEffects } from '../../hooks/useCatanPlayEffects';

export function Play({ session, data, onLeave, onStartNextMatch, startNextMatchPending }: { session: CatanSession; data: GameSnapshot; onLeave: () => void; onStartNextMatch: () => void; startNextMatchPending: boolean }) {
  const { isMobile } = useMobileViewport();
  const [building, setBuilding] = useState<string>(), [selected, setSelected] = useState<number>(), [page, setPage] = useState(0);
  const [panel, setPanel] = useState<'trade' | 'cards' | 'history' | 'help' | 'player' | 'end' | 'info' | 'purchase'>(), [player, setPlayer] = useState(''), [info, setInfo] = useState(''), [review, setReview] = useState(false);
  const panelVersion = useRef(0);
  const renderedPanelVersion = panelVersion.current;
  const openPanel = (next: typeof panel) => { panelVersion.current += 1; setPanel(next); };
  const closePanel = () => { if (renderedPanelVersion === panelVersion.current) { panelVersion.current += 1; setPanel(undefined); } };
  const [discardedTurn, setDiscardedTurn] = useState('');
  const [rollRequest, setRollRequest] = useState(0);
  const [purchaseNotice, setPurchaseNotice] = useState<number>();
  const { effect } = useCatanPlayEffects(data, session.connection.status === 'connected', session.connection.epoch?.current ?? 0);
  useEffect(() => { if (purchaseNotice == null) return; const timer = setTimeout(() => setPurchaseNotice(undefined), 3200); return () => clearTimeout(timer); }, [purchaseNotice]);
  const [clock, setClock] = useState(Date.now);
  const d = data.roomData, self = data.self!, connected = session.connection.status === 'connected' && !session.pending;
  const seats = [...d.playerOrder].sort((a, b) => (d.players[a]?.seatIndex ?? 0) - (d.players[b]?.seatIndex ?? 0));
  const myTurn = d.currentPlayer === data.playerId;
  const active = connected && myTurn && d.gameStatus !== 'end';
  useEffect(() => { setSelected(undefined); setPage(0); }, [data.seq, session.connection.status]);
  useEffect(() => { setBuilding(undefined); }, [d.phaseVersion, d.currentPlayer, session.connection.status]);
  useEffect(() => { const timer = setInterval(() => setClock(Date.now()), 1000); return () => clearInterval(timer); }, []);
  useEffect(() => {
    if (d.gameStatus !== 'action' || d.currentPlayer !== data.playerId) {
      if (panel === 'end' || panel === 'purchase') { panelVersion.current += 1; setPanel(undefined); }
    }
  }, [d.gameStatus, d.currentPlayer, data.playerId, panel]);
  const seconds = d.turnDeadline ? Math.max(0, Math.ceil((Date.parse(d.turnDeadline) - clock) / 1000)) : 0;
  const initial = d.gameStatus === 'setup_settlement' || d.gameStatus === 'setup_road';
  const mode = d.gameStatus === 'setup_settlement' ? 'settlement' : d.gameStatus === 'setup_road' || d.gameStatus === 'free_roads' ? 'road' : d.gameStatus === 'robber' ? 'robber' : building;
  const options: CatanBuildOption[] = mode === 'robber' ? d.board.tiles.filter(tile => tile.id !== d.robber).map(tile => ({ kind: 'robber', target: tile.id, cost: [0, 0, 0, 0, 0] })) : d.legalBuilds.filter(option => option.kind === mode);
  const pages = Math.max(1, Math.ceil(options.length / 6)), candidates = options.slice((page % pages) * 6, (page % pages + 1) * 6);
  const choice = candidates.find(option => option.target === selected);
  const clear = () => { setBuilding(undefined); setSelected(undefined); setPage(0); };
  const submitBuild = () => { if (!active || !choice) return; session.submit(mode === 'robber' ? 'game_move_robber' : 'game_build', mode === 'robber' ? { target: choice.target } : { building: choice.kind, target: choice.target }, { onAccepted: clear }); };
  if (d.gameStatus === 'end' && !review) return <Results data={data} enabled={connected} rematchPending={startNextMatchPending} onExit={onLeave} onReview={() => setReview(true)} onRematch={onStartNextMatch} />;
  const rollEvent = d.activityLog.filter(event => event.kind === 'roll').at(-1);
  const diceValues = d.gameStatus === 'roll' ? [0, 0] : d.dice;
  const diceDisplay = <DiceRoll dice={diceValues} turnKey={data.matchID + ':' + d.turnNumber} rollKey={data.matchID + ':' + (rollEvent?.id ?? 0)} requestEpoch={rollRequest} confirmedRoll={effect?.rollTotal != null} />;
  const hand = <section className="ct-resource-hand" aria-label="我的资源"><span className="ct-resource-label" aria-hidden="true">资源</span>{resources.map((name, resource) => <div key={name} className={effect?.resources[resource] ? 'ct-resource-changed' : undefined} role="group" aria-label={name + '：' + self.resources[resource]} title={name} style={{ color: resourceColors[resource] }}><span><ResourceIcon resource={resource} size={14} /><b>{self.resources[resource]}</b></span><small>{name}</small>{effect?.resources[resource] ? <i key={effect.key} className="ct-resource-change" aria-hidden="true">{effect.resources[resource] > 0 ? '+' : ''}{effect.resources[resource]}</i> : null}</div>)}</section>;
  const buildMenu = <div className="ct-build-actions">{['road', 'settlement', 'city'].map((kind, index) => { const Icon = [Route, House, Building2][index]; return <button type="button" key={kind} disabled={!active || d.gameStatus !== 'action'} aria-label={`建造${buildingNames[kind]}`} onClick={() => { setBuilding(kind); setSelected(undefined); setPage(0); }}><Icon size={17} aria-hidden="true" /><b>{buildingNames[kind]}</b><Cost value={buildingCosts[kind]} /></button>; })}<button type="button" disabled={!active || d.gameStatus !== 'action' || d.deckCount === 0 || buildingCosts.development.some((n, resource) => n > self.resources[resource])} aria-label="购买发展卡" onClick={() => openPanel('purchase')}><Layers3 size={17} aria-hidden="true" /><b>发展卡</b><Cost value={buildingCosts.development} /></button></div>;
  const victimActions = <div className="ct-victim-actions" style={{ gridTemplateColumns: 'repeat(' + Math.max(1, d.victims.length) + ',minmax(0,1fr))' }}>{d.victims.map(id => <ActionButton key={id} variant="primary" disabled={!active} aria-label={'随机拿取' + playerName(id, d.players) + '的 1 张资源'} title={playerName(id, d.players)} onClick={() => session.submit('game_steal', { playerID: id })}><PlayerAvatar name={playerName(id, d.players)} avatar={d.players[id]?.avatar} ai={d.players[id]?.ai} size={20} /><span className="ct-victim-name">{playerName(id, d.players)}</span></ActionButton>)}</div>;
  const primaryAction = d.gameStatus === 'end' ? <ActionButton onClick={() => setReview(false)}>返回结算</ActionButton>
    : d.gameStatus === 'waiting' ? <ActionButton disabled>等待船员入场</ActionButton>
      : d.gameStatus === 'discard' ? <ActionButton disabled>等待所有玩家完成弃牌</ActionButton>
        : !myTurn ? <ActionButton disabled>等待对手行动</ActionButton>
          : d.gameStatus === 'steal' ? victimActions
            : mode ? <ActionButton variant="primary" disabled={!choice || !active} onClick={submitBuild}>{mode === 'robber' ? '确认移动强盗' : `确认${initial ? '放置' : mode === 'city' ? '升级' : '建造'}${buildingNames[mode]}`}<Check size={16} /></ActionButton>
              : d.gameStatus === 'roll' ? <ActionButton variant="primary" disabled={!active} onClick={() => { if (session.submit('game_roll_dice')) setRollRequest(value => value + 1); }}>掷骰子</ActionButton>
                : <ActionButton variant="primary" disabled={!active} onClick={() => openPanel('end')}>结束回合</ActionButton>;
  const action = <GameActionPanel className="ct-action-panel" name="catan-current-action" label="当前操作" primary={primaryAction}>
    {purchaseNotice != null && <div key={purchaseNotice} className="ct-purchase-success"><Feedback><Check size={15} aria-hidden="true" />发展卡购买成功</Feedback></div>}
    {d.gameStatus === 'end' ? null
      : d.gameStatus === 'waiting' ? <><h2>船员正在登岛。</h2><p>等待同桌同步牌局。</p></>
        : d.gameStatus === 'discard' ? <><h2>{d.discards[data.playerId] ? '请选择要弃掉的资源。' : '等待所有玩家完成弃牌。'}</h2><p>所有应弃牌者完成后，才能移动强盗。</p></>
          : !myTurn ? <><div className="ct-command-top">{diceDisplay}{buildMenu}</div>{d.offer && <ActionButton onClick={() => openPanel('trade')}>查看交易报价</ActionButton>}</>
            : d.gameStatus === 'steal' ? <><h2>选一位相邻对手。</h2><p>随机拿取1张资源，不能选择种类。</p></>
              : mode ? <><header className="ct-action-heading"><h2>{mode === 'robber' ? '移动强盗' : `${initial ? '放置起始' : d.gameStatus === 'free_roads' ? '免费修建' : '建造'}${buildingNames[mode]}`}</h2>{!initial && d.gameStatus !== 'free_roads' && mode !== 'robber' && <button type="button" aria-label="取消建造" disabled={!active} onClick={clear}><RotateCcw size={18} /></button>}</header>
                {!options.length && <p>资源不足或暂无合法位置，可重新选择。</p>}
                <div className="ct-candidate-options">{candidates.map((option, index) => <button type="button" key={option.target} disabled={!active} aria-label={`选择候选 ${String.fromCharCode(65 + index)}`} aria-pressed={selected === option.target} onClick={() => setSelected(option.target)}>{String.fromCharCode(65 + index)}{selected === option.target && <Check size={13} />}</button>)}</div>
                <div className="ct-selection-meta"><span>{initial ? '免费起始放置' : d.gameStatus === 'free_roads' ? `还可免费修 ${d.freeRoads} 条` : mode === 'robber' ? '不消耗资源' : <Cost value={choice?.cost ?? buildingCosts[mode]} />}</span>{pages > 1 && <button type="button" aria-label="查看其他合法位置" disabled={!active} onClick={() => { setPage(value => (value + 1) % pages); setSelected(undefined); }}>第 {page % pages + 1} / {pages} 组<ChevronRight size={16} /></button>}</div>
                {choice && choice.cost.some(n => n > 0) && <div className="ct-resource-diff">{choice.cost.map((n, resource) => n > 0 && <span key={resource}><ResourceIcon resource={resource} size={14} />{resources[resource]} {self.resources[resource]} → {self.resources[resource] - n}</span>)}</div>}
              </>
                : <><div className="ct-command-top">{diceDisplay}{buildMenu}</div></>}
    {session.feedback && <Feedback error>{session.feedback}</Feedback>}
  </GameActionPanel>;
  const board = <Board board={d.board} effect={effect} robber={d.robber} players={seats} playerNames={Object.fromEntries(seats.map(id => [id, playerName(id, d.players)]))} footer={hand} candidates={myTurn ? candidates : []} selected={selected} enabled={active} robberMode={mode === 'robber'} onSelect={setSelected} onInspect={message => { setInfo(message); openPanel('info'); }} />;
  const mobileActions = <footer className="ct-mobile-command">{action}<nav><ActionButton disabled={!connected || d.gameStatus !== 'action'} onClick={() => openPanel('trade')}>交易{d.offer ? ' · 有报价' : ''}</ActionButton><ActionButton disabled={!connected} onClick={() => openPanel('cards')}><Layers3 size={16} />发展卡</ActionButton><ActionButton onClick={() => openPanel('history')}><History size={16} />动态</ActionButton></nav></footer>;
  return <GameMatchViewport topbar={<GameMatchTopbar onBack={onLeave} backLabel="离开牌桌" kicker={`CATAN · 第 ${d.round} 轮`} title={data.roomID} status={myTurn ? <span role="timer">{seconds > 0 ? `${seconds}s` : phases[d.gameStatus]}</span> : undefined} actions={[{ id: 'rules', label: '玩法说明', onAction: () => openPanel('help') }]} />}><div className={`ct-play ${isMobile ? 'ct-play-mobile' : ''}`} data-game-play-content><div className="ct-player-strip" style={{ gridTemplateColumns: `repeat(${seats.length}, minmax(0,1fr))` }}>{seats.map((id, index) => <button type="button" key={id} className={id === d.currentPlayer ? 'ct-current' : ''} style={{ '--ct-player-color': playerColors[index] } as React.CSSProperties} aria-label={`查看${playerName(id, d.players)}的公开信息`} onClick={() => { setPlayer(id); openPanel('player'); }}><PlayerAvatar name={playerName(id, d.players)} avatar={d.players[id]?.avatar} ai={d.players[id]?.ai} size={28} /><span>{playerName(id, d.players)}{id === data.playerId && ' · 你'}<small>{data.playerData[id]?.resourceCount ?? 0} 张资源 · {data.playerData[id]?.developmentCount ?? 0} 张发展卡</small></span><b className={effect?.scores[id] ? 'ct-score-gained' : undefined}>{data.playerData[id]?.score ?? 0}<small>分</small></b></button>)}</div><div className="ct-phase"><span>{d.currentPlayer === data.playerId ? '你的回合' : playerName(d.currentPlayer, d.players)} · {phases[d.gameStatus]}</span><span>{diceValues.some(n => n > 0) ? `骰子 ${diceValues.join(' + ')} = ${diceValues[0] + diceValues[1]}` : '两颗六面骰'}</span></div><GameMatchLayout variant="board-with-sidebar" preserve><div className="ct-workspace"><GameBoardActionLayout className="ct-island" label="卡坦岛棋盘与资源" board={board} actions={isMobile ? mobileActions : null} actionBudget={{ normal: 220, compact: 208 }} />
      {!isMobile && <aside className="ct-play-aside">{action}<div className="ct-side-actions"><ActionButton disabled={!connected || d.gameStatus !== 'action'} onClick={() => openPanel('trade')}>发起交易{d.offer ? ' · 查看报价' : ''}</ActionButton><ActionButton onClick={() => openPanel('cards')}>查看我的发展卡</ActionButton></div><section className="ct-achievements"><h3><Trophy size={17} />海岛成就</h3><p>最长道路：{d.longestRoadOwner ? playerName(d.longestRoadOwner, d.players) : '至少 5 条连续道路'}</p><p>最大骑士团：{d.largestArmyOwner ? playerName(d.largestArmyOwner, d.players) : '至少 3 张已打出骑士'}</p></section><section className="ct-activity"><h3>远征动态</h3>{d.activityLog.slice(-5).reverse().map(event => <p key={event.id}>{playerName(event.playerID, d.players)} · {event.message}</p>)}</section></aside>}
    </div></GameMatchLayout>{d.gameStatus === 'discard' && d.discards[data.playerId] > 0 && discardedTurn !== data.matchID + ':' + d.turnNumber && <DiscardPanel key={data.matchID + ':' + d.turnNumber} data={data} session={session} onAccepted={() => setDiscardedTurn(data.matchID + ':' + d.turnNumber)} />}{panel === 'trade' && <TradePanel data={data} session={session} onClose={closePanel} />}{panel === 'cards' && <DevelopmentPanel data={data} highlightCard={effect?.purchasedCard} session={session} onClose={closePanel} />}{panel && ['help', 'history', 'player', 'end', 'info', 'purchase'].includes(panel) && <Dialog title={panel === 'help' ? '探索途中，随手查一眼。' : panel === 'history' ? '远征动态' : panel === 'end' ? '结束当前回合？' : panel === 'player' ? `${playerName(player, d.players)}的公开信息` : panel === 'purchase' ? '购买一张发展卡？' : '港口说明'} onClose={closePanel} footer={panel === 'purchase' ? <ActionButton variant="primary" disabled={!active || d.gameStatus !== 'action' || d.deckCount === 0 || buildingCosts.development.some((n, resource) => n > self.resources[resource])} onClick={() => { session.submit('game_buy_development', {}, { onAccepted: () => { closePanel(); setPurchaseNotice(value => (value ?? 0) + 1); } }); }}>确认购买发展卡</ActionButton> : panel === 'end' ? <><ActionButton onClick={closePanel}>继续建设</ActionButton><ActionButton variant="primary" disabled={!active || d.gameStatus !== 'action'} onClick={() => { session.submit('game_end_turn', {}, { onAccepted: closePanel }); }}>确认结束回合</ActionButton></> : undefined}>
      {(panel === 'end' || panel === 'purchase') && session.feedback && <Feedback error>{session.feedback}</Feedback>}
      {panel === 'help' && <><p>村庄 1 分，城市 2 分，最长道路和最大骑士团各 2 分。秘密胜利点也计入本人总分，在自己的回合达到 10 分获胜。</p>{Object.entries(buildingCosts).map(([kind, cost]) => <p className="ct-quick-cost" key={kind}><b>{buildingNames[kind]}</b><Cost value={cost} /></p>)}<p>7：所有资源超过 7 张的玩家先弃一半 → 移动强盗 → 随机偷取相邻对手的一张资源。骑士不触发弃牌。</p><p>每回合最多打出一张旧的非胜利点卡。银行 4:1，通用港口 3:1，专用港口 2:1；需要在港口节点拥有建筑。</p></>}
      {panel === 'history' && d.activityLog.slice().reverse().map(event => <p className="ct-log-row" key={event.id}>#{event.id} · {playerName(event.playerID, d.players)} · {event.message}</p>)}
      {panel === 'player' && <><dl className="ct-public-stats">{[['公开得分', data.playerData[player]?.score], ['资源总数', data.playerData[player]?.resourceCount], ['发展卡', data.playerData[player]?.developmentCount], ['道路', data.playerData[player]?.roads], ['村庄', data.playerData[player]?.settlements], ['城市', data.playerData[player]?.cities], ['已打骑士', data.playerData[player]?.knights]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? 0}</dd></div>)}</dl><p className="ct-public-hint">资源种类、发展卡内容与秘密胜利点只对本人可见。</p></>}
      {panel === 'purchase' && <><p>消耗羊毛 1、麦子 1、矿石 1。新购行动卡下回合可使用，胜利点卡立即计入你的秘密分。</p><Cost value={buildingCosts.development} /></>}{panel === 'end' && <p>资源保留到下一回合，未成交的报价会失效。手牌超过 7 张时，下一次掷出 7 需要弃掉一半。</p>}{panel === 'info' && <p>{info}</p>}
    </Dialog>}</div></GameMatchViewport>;
}
