import { useGameViewport as useMatchViewport } from '@/components/GameUI/GameViewport';
import { GameMatchLayout } from '@/components/GameUI/GameMatchLayout';
import { GameHorizontalRail } from '@/components/GameUI/GameHorizontalRail';
import { GameMatchViewport } from '@/components/GameUI/GameMatchViewport';
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bot,
  CircleHelp,
  Dices,
  Flag,
  History,
  Map,
  Settings2,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameMatchTopbar } from '@/components/GameUI/GameMatchTopbar';
import { GameMobileTopbarCountdown } from '@/components/GameUI/GameMobileTopbar';
import { PlayerAvatar } from '../../components/AppShell';
import { GameAvatar } from '@/components/GameUI/GameAvatar';
import { Dialog } from '../../components/Dialog';
import type { CantStopSession } from '../../hooks/useCantStopSession';
import {
  COLUMNS,
  TARGET_COLUMNS,
  actionSourceLabel,
  actionSummary,
  claimedCount,
  columnHeight,
  ownerAt,
  playerColor,
  progressAt,
  savedProgress,
  savedStepCount,
  statusTitle,
  turnGain,
  type Progress,
} from '../../model/board';
import {
  isChoosing,
  isDeciding,
  isMyTurn,
  isTransition,
} from '../../model/selectors';
import {
  playerLabel,
  playerName,
  turnKey,
  type GameSnapshot,
} from '../../model/session';
import { Results } from '../Results';
import { PlayPanel } from '../../components/PlayPanel';
import { useClimbEffects } from '../../components/PlayEffects/useClimbEffects';
import { useClimbAudio } from '../../components/PlayEffects/useClimbAudio';
import { MotionCanvas } from '../../components/PlayEffects/MotionCanvas';
import type { ClimbEvent } from '../../components/PlayEffects/events';
import '../../components/PlayEffects/index.css';
import '../../components/PlayEffects/players.css';

function useCountdown(deadline?: string) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!deadline) return;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [deadline]);
  if (!deadline) return '';
  return `${Math.ceil(Math.max(0, new Date(deadline).getTime() - now) / 1000)}s`;
}

function PlayerBar({ data, event, reduced }: { data: GameSnapshot; event?: ClimbEvent; reduced: boolean }) {
  return <GameHorizontalRail name="cantstop-players" label="玩家与登顶进度，可左右滑动"
    activeID={data.roomData.currentPlayer} itemIDs={data.roomData.playerOrder} itemAttribute="data-cs-player" reduced={reduced}
    className="cs-player-rail" railClassName={`cs-players-row players-${data.roomData.playerOrder.length}`}>
    {data.roomData.playerOrder.map(id => {
      const player = data.roomData.players[id];
      const seat = player?.seatIndex ?? 0;
      const active = id === data.roomData.currentPlayer;
      const self = id === data.playerId;
      const style = { '--player': playerColor(seat) } as CSSProperties;
      const name = playerName(id, data.roomData.players);
      const status = data.result?.winnerID === id ? '本局登顶者'
        : active ? isTransition(data) ? '本轮已结束' : '本回合行动' : player?.online || player?.ai ? '等待回合' : '暂时离线';
      return <article key={id} style={style} data-cs-player={id} aria-current={active ? 'true' : undefined}
        aria-label={`${name}${player?.ai ? '，AI 玩家' : self ? '，你' : ''}，${status}，已占领 ${claimedCount(data, id)} 条路线，共 ${TARGET_COLUMNS} 条`}
        className={`cs-player-chip ${active ? 'current' : ''} ${self ? 'self' : ''}`}>
        <div className="cs-player-identity">
        <GameAvatar className="cs-avatar cs-game-avatar" name={playerName(id, data.roomData.players)} avatar={player?.avatar} ai={player?.ai} size={32}
          renderFallback={() => player?.ai ? <Bot size={18} strokeWidth={1.5} /> : <b>{Array.from(playerName(id, data.roomData.players))[0] || '山'}</b>} />
        <div className="cs-player-name"><b title={name}><span className="cs-player-label">{name}</span></b>
          <small>{status}</small></div></div>
        <div className="cs-player-progress">
        <span className="cs-flag-count" data-cs-credit={event?.kind === 'bank' && event.playerID === id && event.claims.length ? event.key : undefined}><Flag size={13} />
          <b>{claimedCount(data, id)}</b><small>/{TARGET_COLUMNS}</small>{data.roomData.gameStatus !== 'end' && <span className="cs-flag-dots" aria-hidden="true">{[0,1,2].map(index => <i key={index} className={index < claimedCount(data,id) ? 'filled' : ''} />)}</span>}</span>
        {(player?.ai || self) && <span className="cs-player-kind">{player?.ai ? 'AI' : '你'}</span>}</div>
      </article>;
    })}
  </GameHorizontalRail>;
}

function Board({
  data,
  preview,
  compact = false, event, flying = false, mobile = false, onProgress,
}: {
  data: GameSnapshot;
  preview?: Progress;
  compact?: boolean; event?: ClimbEvent; flying?: boolean; mobile?: boolean; onProgress?: () => void;
}) {
  const activeID = data.roomData.currentPlayer || data.playerId;
  const activePlayer = data.roomData.players[activeID];
  const activeSeat = activePlayer?.seatIndex ?? 0;
  const activeSaved = savedProgress(data.playerData[activeID]);
  return <section className={`cs-route-board ${compact ? 'compact' : ''}`}
    data-cs-effect={event?.kind}
    role="img"
    aria-label={`十一条路线棋盘，当前玩家 ${playerLabel(activeID, data.roomData.players)}`}>
    <header>{mobile ? <><div><span>THE ELEVEN TRAILS</span><p>先占领 <b>{TARGET_COLUMNS}</b> 条路线获胜</p></div>
      <button type="button" aria-label="查看棋盘进度" onClick={onProgress}><Flag size={16} /></button></>
      : <><span>THE ELEVEN TRAILS</span><span>率先占领 <b>{TARGET_COLUMNS}</b> 条路线</span></>}</header>
    <div className="cs-mountain-lines" aria-hidden="true">
      <svg viewBox="0 0 950 420" preserveAspectRatio="none">
        {[0, 1, 2, 3, 4, 5, 6].map(index => <path key={index}
          d={`M ${-180 + index * 25} 410 Q 260 ${420 - index * 18} 400 ${100 + index * 18} Q 470 ${-20 + index * 22} 560 ${115 + index * 20} Q 690 ${350 + index * 2} ${1080 - index * 20} 410`}
          fill="none" stroke="currentColor" />)}
      </svg>
    </div>
    <div className="cs-columns">{COLUMNS.map(column => {
      const owner = ownerAt(data.roomData.claimedBy, column);
      const ownerSeat = data.roomData.players[owner]?.seatIndex ?? activeSeat;
      const runner = progressAt(data.roomData.runners, column);
      const ghost = progressAt(preview, column);
      const hasRunner = runner > 0;
      const hasGhost = ghost > 0 && ghost !== runner;
      const style = {
        '--player': owner ? playerColor(ownerSeat) : playerColor(activeSeat),
      } as CSSProperties;
      return <div className={[
        'cs-column',
        hasRunner ? 'active' : '',
        owner ? 'closed' : '',
        hasGhost ? 'preview' : '',
      ].filter(Boolean).join(' ')}
        key={column} style={style} data-cs-column={column}>
        <div className="cs-column-cells"><div className="cs-summit">
          <Flag size={17} fill={owner ? 'currentColor' : 'none'} />
          </div>
          {Array.from({ length: columnHeight(column) }, (_, index) =>
            columnHeight(column) - index).map(step => {
            const temporary = hasRunner
              && step <= runner
              && step > progressAt(activeSaved, column);
            const ghostStep = hasGhost && ghost === step;
            return <div key={step} data-cs-step={step} className={[
              'cs-step',
              temporary ? 'temporary' : '',
              ghostStep ? 'ghost' : '',
            ].filter(Boolean).join(' ')}>
              <span className="cs-saved-pins">{data.roomData.playerOrder.map(playerID => {
                const player = data.roomData.players[playerID];
                const seat = player?.seatIndex ?? 0;
                return progressAt(savedProgress(data.playerData[playerID]), column) === step
                  ? <i key={playerID}
                    title={`${playerLabel(playerID, data.roomData.players)}：${column}号 ${step}/${columnHeight(column)}`}
                    style={{ background: playerColor(seat) }} />
                  : null;
              })}</span>
              {runner === step && <span className="cs-runner" data-cs-flying={flying && event?.playerID === activeID && event.to[column] !== undefined ? 'true' : undefined} title="本回合临时进度，尚未保存" />}
              {ghostStep && <span className="cs-ghost-pin" />}
            </div>;
          })}</div>
        <b>{column}</b><small>{owner ? '已占领' : `${columnHeight(column)} 阶`}</small>
      </div>;
    })}</div>
    <footer><span><i className="cs-legend-saved" />已保存</span>
      <span><i className="cs-legend-runner" />本回合</span>
      <span><i className="cs-legend-ghost" />下一步</span></footer>
    {mobile && <div className="cs-board-turn"><RunnerSlots data={data} /><strong>{data.roomData.gameStatus === 'banked' ? data.roomData.lastAction?.gain ?? 0
      : data.roomData.gameStatus === 'bust' ? data.roomData.lostGain : turnGain(data)}<small>{data.roomData.gameStatus === 'banked' ? ' 步已保存' : data.roomData.gameStatus === 'bust' ? ' 步归零' : ' 步未存'}</small></strong></div>}
  </section>;
}

function RunnerSlots({ data }: { data: GameSnapshot }) {
  const columns = Object.keys(data.roomData.runners).map(Number).sort((a, b) => a - b);
  return <div className="cs-runner-slots"><span>本回合</span>
    {[0, 1, 2].map(index => {
      const column = columns[index];
      return <span key={index} className={column ? 'used' : ''}>
        <i className="cs-slot-dot" />{column || '—'}</span>;
    })}</div>;
}

function ActivityStrip({
  data,
  onOpen,
  compact = false,
}: {
  data: GameSnapshot;
  onOpen: () => void;
  compact?: boolean;
}) {
  const last = data.roomData.lastAction;
  if (compact) return <button className="cs-log-link" type="button" aria-label="查看攀登日志" onClick={onOpen}>
    <History size={13} />攀登日志<ArrowUpRight size={13} /></button>;
  return <button className="cs-activity" type="button"
    aria-label="查看最近记录" onClick={onOpen}>
    <History size={15} /><span>{last
      ? actionSummary(last, id => playerLabel(id, data.roomData.players))
      : '牌桌刚刚开始，等待第一掷。'}</span>
    {last && <b>{actionSourceLabel(last)}<ArrowRight size={12} /></b>}
  </button>;
}

export function Play({
  session,
  data,
  onLeave,
  onStartNextMatch,
  startNextMatchPending,
}: {
  session: CantStopSession;
  data: GameSnapshot;
  onLeave: () => void;
  onStartNextMatch: () => void;
  startNextMatchPending: boolean;
}) {
  const matchMobile = useMatchViewport().width < 768;
  const [rollRequest, setRollRequest] = useState(0);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => { const media = window.matchMedia('(prefers-reduced-motion: reduce)'), update = () => setReduced(media.matches); media.addEventListener('change', update); return () => media.removeEventListener('change', update); }, []);
  const feel = useClimbEffects(data, reduced);
  const audio = useClimbAudio(data);
  const [selectedActionID, setSelectedActionID] = useState<string>();
  const [hoveredActionID, setHoveredActionID] = useState<string>();
  const [panel, setPanel] = useState<'rules' | 'scores' | 'log' | 'routes'>();
  const [reviewing, setReviewing] = useState(false);
  const enabled = session.connection.status === 'connected' && !session.pending;
  const countdown = useCountdown(data.roomData.turnDeadline);
  const key = turnKey(data);
  const previousKey = useRef(key);
  const selectedOption = data.roomData.pairingOptions.find(option =>
    option.actionID === selectedActionID);
  const hoveredOption = data.roomData.pairingOptions.find(option =>
    option.actionID === hoveredActionID);
  const preview = selectedOption?.runnerPositions
    ?? hoveredOption?.runnerPositions;
  const phase = data.roomData.gameStatus;
  const activeName = playerLabel(data.roomData.currentPlayer, data.roomData.players);

  useEffect(() => {
    const changed = previousKey.current !== key; previousKey.current = key;
    setSelectedActionID(previous => data.roomData.gameStatus === 'choose' && isMyTurn(data)
      ? !changed && data.roomData.pairingOptions.some(option => option.actionID === previous) ? previous
        : data.roomData.pairingOptions.length === 1 ? data.roomData.pairingOptions[0].actionID : undefined : undefined);
    setHoveredActionID(previous => !changed && data.roomData.pairingOptions.some(option => option.actionID === previous) ? previous : undefined);
  }, [key, data]);

  if (phase === 'end' && !reviewing) {
    return <Results data={data} onExit={onLeave}
      onReview={() => setReviewing(true)} onRematch={onStartNextMatch}
      enabled={enabled} rematchPending={startNextMatchPending} />;
  }

  const submitAdvance = () => {
    if (enabled && isMyTurn(data) && phase === 'choose' && selectedOption) session.submit('game_advance', { actionID: selectedOption.actionID });
  };
  const roll = () => { if (enabled && isMyTurn(data) && (phase === 'roll' || phase === 'decide') && session.submit('game_roll_dice')) { audio.rollAudio(); setRollRequest(value => value + 1); } };
  const bank = () => { if (enabled && isMyTurn(data) && phase === 'decide' && turnGain(data) > 0) session.submit('game_bank'); };
  const latestLog = [...data.roomData.activityLog].slice(-8).reverse();
  const ranked = [...data.roomData.playerOrder].sort((a, b) =>
    claimedCount(data, b) - claimedCount(data, a)
      || savedStepCount(data.playerData[b]) - savedStepCount(data.playerData[a])
      || (data.roomData.players[a]?.seatIndex ?? 0)
        - (data.roomData.players[b]?.seatIndex ?? 0));

  const matchActionContent = (<footer className="cs-mobile-dock">
      <div><b>{statusTitle(data)}</b>
        <small>{isTransition(data) ? '本轮已结束' : isMyTurn(data) ? '轮到你行动' : `等待 ${activeName || '玩家'}`}</small></div>
      {phase === 'roll' && <ActionButton variant="primary"
        disabled={!enabled || !isMyTurn(data)}
        onClick={roll} pending={session.pending?.type === 'game_roll_dice'}>
        掷骰<Dices size={15} /></ActionButton>}
      {phase === 'choose' && <ActionButton variant="primary"
        disabled={!enabled || !isMyTurn(data) || !selectedOption}
        pending={session.pending?.type === 'game_advance'} onClick={submitAdvance}>前进<ArrowRight size={14} /></ActionButton>}
      {phase === 'decide' && <><ActionButton disabled={!enabled || !isMyTurn(data) || turnGain(data) <= 0}
        onClick={bank} pending={session.pending?.type === 'game_bank'}>收手<ShieldCheck size={14} /></ActionButton>
        <ActionButton variant="primary" disabled={!enabled || !isMyTurn(data)}
          onClick={roll} pending={session.pending?.type === 'game_roll_dice'}>再掷<Dices size={14} /></ActionButton></>}
      {isTransition(data) && <span className="cs-auto-next" role="status">自动轮换中<ArrowRight size={14} /></span>}
    </footer>);
  return <GameMatchViewport className={phase !== 'end' ? 'cs-match-live' : undefined} actions={matchMobile && phase === 'end' ? matchActionContent : undefined} topbar={<GameMatchTopbar
        onBack={onLeave}
        backLabel="离开牌桌"
        kicker={`CAN'T STOP · 第 ${data.roomData.turnNumber || 1} 回合`}
        title={phase === 'end' ? '终局棋盘' : statusTitle(data)}
        status={phase !== 'end' && isMyTurn(data) && countdown
        ? <GameMobileTopbarCountdown>{countdown}</GameMobileTopbarCountdown>
        : undefined}
        actions={[ ...[ { id: 'rules' as const, label: "规则速览", onAction: () => setPanel('rules'), icon: <><BookOpen size={18} /></> } ], ...[ { id: 'settings' as const, label: "牌桌菜单", onAction: () => setPanel('routes'), icon: <><Settings2 size={18} /></> } ] ]} />}><div ref={feel.root} className="cs-play" data-testid="cantstop-play" data-game-play-content data-game-match-flow="column"><header className="cs-game-header" data-game-desktop-topbar>
      <button type="button" aria-label="离开牌桌" onClick={onLeave}>
        <ArrowLeft size={20} /></button>
      <div><small>CAN&apos;T STOP · ONLINE TABLE</small>
        <h1>{phase === 'end' ? '终局棋盘' : statusTitle(data)}
          <span>·</span>{data.roomData.turnNumber || 1}</h1></div>
      {reviewing && <button className="cs-review-banner" type="button"
        onClick={() => setReviewing(false)}>正在查看终局棋盘 · 返回结算
        <ArrowRight size={14} /></button>}
      <span className="cs-game-mode"><Map size={15} />3 条路线登顶获胜</span>
      <b className="cs-game-timer">{countdown}</b>
      <button type="button" aria-label="规则速览" onClick={() => setPanel('rules')}>
        <BookOpen size={18} /></button>
      <button type="button" aria-label="牌桌菜单" onClick={() => setPanel('routes')}>
        <Settings2 size={18} /></button>
    </header>{session.feedback && <div className="cs-game-toast">{session.feedback}</div>}<GameMatchLayout variant="table"><main className="cs-game-layout"><section className="cs-board-side" data-game-match-group data-game-layout-region="board" data-game-region-priority="essential" data-game-region-label="棋盘">
      <PlayerBar data={data} event={feel.event} reduced={reduced} />
      <Board data={data} preview={preview} event={feel.event} flying={feel.flying} mobile={matchMobile && phase !== 'end'} onProgress={() => setPanel('routes')} />
      {!matchMobile && <><div className="cs-under-board"><RunnerSlots data={data} />
        <span>{isChoosing(data) ? '选择配对后，棋盘会预览落点'
          : isDeciding(data) ? `当前行动：${activeName}` : '服务端权威同步中'}</span></div>
      <ActivityStrip data={data} onOpen={() => setPanel('log')} /></>}
    </section>
    <aside className="cs-action-side" data-game-layout-region="actions" data-game-region-priority="essential" data-game-region-label="当前行动" aria-label="当前行动">
      <PlayPanel data={data} enabled={enabled}
        selectedActionID={selectedActionID}
        hoveredActionID={hoveredActionID}
        setSelectedActionID={value => { if (value !== selectedActionID) audio.selectAudio(); setSelectedActionID(value); }}
        setHoveredActionID={setHoveredActionID}
        onRoll={roll} onAdvance={submitAdvance} onBank={bank} request={rollRequest} reduced={reduced} onLand={index => { feel.land(index); audio.landAudio(); }} pending={session.pending?.type} />
      <section className="cs-event-panel" data-game-scroll-region="cantstop-recent-actions" aria-label="最近行动"><header><h3>最近记录</h3>
        <button type="button" onClick={() => setPanel('log')}>
          <History size={15} /></button></header>
        {latestLog.length ? latestLog.slice(0, 4).map(action =>
          <article key={action.id}><span>{action.kind === 'roll' ? <Dices size={16} />
            : action.kind === 'bank' ? <ShieldCheck size={16} />
              : action.kind === 'bust' ? <TriangleAlert size={16} /> : <Flag size={16} />}</span>
            <div><p>{actionSummary(action, id => playerLabel(id, data.roomData.players))}</p>
              <small>{actionSourceLabel(action)}</small></div>
            {!!action.gain && <b>{action.gain > 0 ? `+${action.gain}` : action.gain}</b>}</article>)
          : <div className="cs-event-empty"><CircleHelp size={18} />
            <p>行动记录会在第一掷之后出现。</p></div>}
      </section>
    </aside></main></GameMatchLayout>{matchMobile && phase !== 'end' && <footer className="cs-game-tail"><span><i />我的脚印：{savedStepCount(data.playerData[data.playerId])} 步已保存</span><ActivityStrip data={data} onOpen={() => setPanel('log')} compact /></footer>}{phase !== 'end' && <MotionCanvas ref={feel.canvas} root={feel.root} data={data} event={feel.event} reduced={reduced} onReady={feel.ready} onImpact={feel.impact} onDone={feel.done} />}{panel === 'scores' && <Dialog title="登顶进度" eyebrow="SCOREBOARD"
      onClose={() => setPanel(undefined)}>
      <div className="cs-score-dialog cs-match-reference">{ranked.map(id => <div key={id}>
        <PlayerAvatar name={playerName(id, data.roomData.players)}
          avatar={data.roomData.players[id]?.avatar}
          ai={data.roomData.players[id]?.ai} size={32} />
        <b>{playerLabel(id, data.roomData.players)}</b>
        <span>{claimedCount(data, id)} 条路线</span>
        <span>{savedStepCount(data.playerData[id])} 步</span></div>)}</div>
    </Dialog>}{panel === 'log' && <Dialog title="回合记录" eyebrow="ACTION LOG"
      onClose={() => setPanel(undefined)}>
      <ol className="cs-log-list">{latestLog.map(action =>
        <li key={action.id}><span>{action.kind === 'roll' ? <Dices size={16} />
          : action.kind === 'bank' ? <ShieldCheck size={16} />
            : action.kind === 'bust' ? <TriangleAlert size={16} /> : <Flag size={16} />}</span>
          <div><p>{actionSummary(action, id => playerLabel(id, data.roomData.players))}</p>
            <small>第 {action.turnNumber} 回合 · 第 {action.rollNumber} 掷 · {actionSourceLabel(action)}</small></div>
          {!!action.gain && <b>{action.gain > 0 ? `+${action.gain}` : action.gain}</b>}</li>)}</ol>
    </Dialog>}{panel === 'routes' && <Dialog title="十一条路线" eyebrow="TRAIL MAP"
      footer={<><ActionButton onClick={() => setPanel('scores')}>登顶进度</ActionButton><ActionButton onClick={() => setPanel('log')}>查看牌桌动态</ActionButton></>}
      onClose={() => setPanel(undefined)}>
      <div className="cs-route-dialog cs-match-reference">{COLUMNS.map(column => {
        const owner = ownerAt(data.roomData.claimedBy, column);
        return <div key={column}><b>{column}</b>
          <span>{columnHeight(column)} 阶</span>
          <small>{owner ? `${playerLabel(owner, data.roomData.players)} 已占领`
            : progressAt(data.roomData.runners, column)
              ? `临时 ${progressAt(data.roomData.runners, column)} 阶`
              : '开放中'}</small>
          {!owner && data.roomData.playerOrder.map(id => {
            const steps = progressAt(savedProgress(data.playerData[id]), column);
            return steps ? <small key={id}>{playerName(id, data.roomData.players)}：已保存 {steps} 阶</small> : null;
          })}</div>;
      })}</div>
    </Dialog>}{panel === 'rules' && <Dialog title="一分钟，读懂这局"
      eyebrow="QUICK RULES" onClose={() => setPanel(undefined)}>
      <div className="cs-quick-rules cs-match-reference">
        {[
          ['01', '四骰，两组', '把四枚骰子两两配对，每组点数和对应一条路线。'],
          ['02', '最多三条路', '每回合最多使用三位临时攀登者，不能开启第四条新路线。'],
          ['03', '收手才保存', '继续掷骰若无路可走，只失去本回合临时进度。'],
          ['04', '三列即获胜', '临时到顶后收手才封列，率先占领三列获胜。'],
        ].map(([no, title, text]) => <div key={no}><span>{no}</span>
          <section><b>{title}</b><p>{text}</p></section></div>)}
      </div>
    </Dialog>}</div></GameMatchViewport>;
}
