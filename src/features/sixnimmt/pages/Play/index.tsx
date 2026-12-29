import { useGameViewport as useMatchViewport } from '@/components/GameUI/GameViewport';
import { GameMatchLayout } from '@/components/GameUI/GameMatchLayout';
import { GameMatchViewport } from '@/components/GameUI/GameMatchViewport';
import { useEffect, useMemo, useState, type ComponentProps } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CircleHelp,
  Grid2X2,
  Hand,
  History,
  LockKeyhole,
  RotateCcw,
  SkipForward,
  Trophy,
} from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameHorizontalRail } from '@/components/GameUI/GameHorizontalRail';
import { GameActionPanel } from '@/components/GameUI/GameUI';
import { Palette, Play as PlayIcon } from 'lucide-react';
import { Effects } from '../../components/PlayMotion/Effects';
import type { SixNimmtRow } from '@/api/generated/game-platform';
import { storedPlayStyle, styleNames, styleStorageKey, type PlayStyle, type PresentedScores } from '../../components/PlayMotion/model';
import { usePlayMotion, type ActivePlacement } from '../../components/PlayMotion/usePlayMotion';
import '../../styles/match.css';
import { GameMatchTopbar } from '@/components/GameUI/GameMatchTopbar';
import { GameMobileTopbarCountdown } from '@/components/GameUI/GameMobileTopbar';
import { Bull, PlayerAvatar } from '../../components/AppShell';
import {
  BullScore,
  CardBack,
  NumberCard as GameNumberCard,
} from '../../components/Card';
import { Dialog } from '../../components/Dialog';
import type { SixNimmtSession } from '../../hooks/useSixNimmtSession';
import { bullheads, rowLetters, targetRow } from '../../model/cards';
import {
  isMyRowChoice,
  isSelecting,
} from '../../model/selectors';
import {
  playerLabel,
  playerName,
  turnKey,
  type GameSnapshot,
} from '../../model/session';
import { Results } from '../Results';

function NumberCard(props: ComponentProps<typeof GameNumberCard>) {
  const className = [props.className, props.value >= 100 ? 'sn-number-three-digits' : ''].filter(Boolean).join(' ');
  return <GameNumberCard {...props} className={className} />;
}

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


function PlayerBar({ data, scores }: { data: GameSnapshot; scores?: PresentedScores }) {
  const revealing = data.roomData.gameStatus === 'revealing';
  return <GameHorizontalRail name="sixnimmt-players" label="玩家状态" activeID={data.playerId} itemIDs={data.roomData.playerOrder} itemAttribute="data-sn-player" className="sn-player-rail" railClassName="sn-players-bar" reduced>
    {data.roomData.playerOrder.map(id => {
      const player = data.roomData.players[id], score = data.playerData[id], self = id === data.playerId;
      const resolution = data.roomData.lastResolution;
      const revealedCard = revealing && resolution?.roundNo === data.roomData.roundNo && resolution.turnNo === data.roomData.turnNo
        ? resolution.selections.find(selection => selection.playerID === id)?.card : undefined;
      return <article key={id} data-sn-player={id} className={self ? 'self' : ''} title={playerName(id, data.roomData.players)}>
        <PlayerAvatar name={playerName(id, data.roomData.players)} avatar={player?.avatar} ai={player?.ai} size={28} />
        <div><b>{playerName(id, data.roomData.players)}</b><span>{revealedCard != null ? '出牌 ' + revealedCard : revealing ? '已亮牌' : score?.locked ? '已锁定' : player?.online ? '选牌中' : '暂离'}</span></div>
        <span data-sn-score={id}><BullScore value={scores?.[id]?.totalPenalty ?? score?.totalPenalty ?? 0} /></span>
      </article>;
    })}
  </GameHorizontalRail>;
}

function ResolutionQueue({ data, active, completedCards }: { data: GameSnapshot; active?: ActivePlacement; completedCards?: number[] }) {
  const resolution = data.roomData.lastResolution;
  if (!resolution?.selections.length) return <section className="sn-reveal-queue sn-empty-queue"><span>待亮牌</span><small>锁定后统一亮牌</small></section>;
  const current = resolution.turnNo === data.roomData.turnNo;
  return <section className="sn-reveal-queue"><span>{active?.replay ? '回放' : active ? '入列' : data.roomData.gameStatus === 'revealing' ? '亮牌' : current ? '入列' : '上轮'}</span>
    <GameHorizontalRail name="sixnimmt-reveal-order" label="公开入列顺序" activeID={String(active?.placement.card ?? data.roomData.pendingChoice?.card ?? '')} itemIDs={resolution.selections.map(item => String(item.card))} itemAttribute="data-sn-queue-card" className="sn-queue-rail" railClassName="sn-queue-cards" reduced>
      {resolution.selections.map((selection, index) => {
        const resolved = completedCards == null ? !!resolution.placements[index] : completedCards.includes(selection.card);
        return <div key={selection.playerID + ':' + selection.card} data-sn-queue-card={selection.card} title={playerName(selection.playerID, data.roomData.players) + ' · ' + selection.card} className={active?.placement.card === selection.card ? 'current' : resolved ? 'resolved' : ''}>
          <strong>{selection.card}</strong><small>{playerName(selection.playerID, data.roomData.players)}</small>{resolved && <Check size={10} />}
        </div>;
      })}
    </GameHorizontalRail><small>小→大</small>
  </section>;
}

function Table({
  data,
  selectedCard,
  selectedRow,
  onSelectRow, active, rows,
}: {
  data: GameSnapshot;
  selectedCard?: number;
  selectedRow?: number;
  onSelectRow: (index: number) => void; active?: ActivePlacement; rows: SixNimmtRow[];
}) {
  const choosing = isMyRowChoice(data);
  const previewRow = selectedCard != null && isSelecting(data) && !active
    ? targetRow(data.roomData.rows.map(row => row.cards), selectedCard)
    : -2;
  return <section className={`sn-table ${choosing ? 'sn-choosing-row' : ''}`}>
    <header><span><Grid2X2 size={15} />公共牌桌
      <small>4 行 · 每行最多 5 张</small></span>
      <span>第 6 张，收走前 5 张 <Bull size={14} /></span></header>
    <div>{rows.map(row => {
      const cost = choosing ? data.roomData.pendingChoice?.rowPenalties[row.index] ?? row.bullheads : row.bullheads;
      const predicted = previewRow === row.index;
      const chosen = selectedRow === row.index;
      return <button type="button" key={row.index}
        data-sn-row={row.index}
        data-click-sound="false"
        className={[
          'sn-table-row',
          row.cards.length === 5 ? 'full' : '',
          predicted ? 'sn-row-predicted' : '',
          chosen ? 'sn-row-selected' : '',
          active?.placement.rowIndex === row.index ? 'sn-animated-row' : '',
        ].filter(Boolean).join(' ')}
        disabled={!choosing}
        aria-pressed={chosen}
        aria-label={`收取 ${rowLetters[row.index]} 行，${cost} 牛头`}
        onClick={() => onSelectRow(row.index)}>
        <span className="sn-row-id"><b>{rowLetters[row.index]}</b>
          <small>{row.cards.length}/5</small></span>
        <span className="sn-row-cards">
          {Array.from({ length: 5 }, (_, index) => <span className={'sn-table-slot' + (active?.placement.rowIndex === row.index && active.stage === 'collect' ? ' sn-collected-card' : '')} data-sn-slot={row.index + '-' + index} data-sn-table-card={row.cards[index]} key={index}>
            {row.cards[index] ? <NumberCard value={row.cards[index]} compact /> : <i aria-hidden="true">{index + 1}</i>}
          </span>)}
          <span className="sn-sixth-slot"><b>6</b><small>收牛</small></span>
        </span>
        <span className="sn-row-cost" title={`本行 ${cost} 牛头`}><Bull size={15} /><b>{cost}</b></span>
        {chosen && <Check className="sn-row-check" size={13} />}
      </button>;
    })}</div>
    <footer><span><i />按数字递增，靠近小于自己的最大行尾</span>
      <span><i />第六张收牛</span></footer>
  </section>;
}

interface ActionProps {
  data: GameSnapshot; selectedCard?: number; selectedRow?: number; enabled: boolean;
  onLock: () => void; onUnlock: () => void; onChooseRow: () => void; onRules: () => void; onResults: () => void;
  onSkipMotion?: () => void;
  motionInfo?: { summary: string; detail: string; penalty?: number };
}
function MainAction({ data, selectedCard, selectedRow, enabled, onLock, onUnlock, onChooseRow, onRules, onResults, onSkipMotion }: ActionProps) {
  const phase = data.roomData.gameStatus, locked = data.playerData[data.playerId]?.locked;
  if (phase === 'roundEnd' || phase === 'end') return <ActionButton onClick={onResults}>返回结算<ArrowRight size={16} /></ActionButton>;
  if (onSkipMotion) return <ActionButton onClick={onSkipMotion} aria-label="跳过入列动画">跳过动画<SkipForward size={16} /></ActionButton>;
  if (phase === 'selecting' && locked) return <ActionButton disabled={!enabled} onClick={onUnlock}><RotateCcw size={14} />撤回选择</ActionButton>;
  if (phase === 'selecting') return <ActionButton variant="primary" disabled={!enabled || selectedCard == null} onClick={onLock}>{selectedCard == null ? '选择手牌' : '锁定 ' + selectedCard}<LockKeyhole size={14} /></ActionButton>;
  if (isMyRowChoice(data)) return <ActionButton variant="primary" disabled={!enabled || selectedRow == null} onClick={onChooseRow}>{selectedRow == null ? '选择一行' : '确认 ' + rowLetters[selectedRow] + ' 行'}<ArrowRight size={14} /></ActionButton>;
  return <ActionButton onClick={onRules}>玩法速查<BookOpen size={14} /></ActionButton>;
}
function ActionPanel(props: ActionProps) {
  const { data, selectedCard, selectedRow } = props, phase = data.roomData.gameStatus, self = data.playerData[data.playerId];
  const preview = selectedCard == null ? -1 : targetRow(data.roomData.rows.map(row => row.cards), selectedCard);
  return <GameActionPanel className="sn-action-panel" name="sixnimmt-current-action" label="当前行动" primary={<MainAction {...props} />}>
    {props.motionInfo ? <><h2 className={props.motionInfo.penalty != null ? 'sn-motion-notice' : undefined} data-sn-penalty={props.motionInfo.penalty}>{props.motionInfo.summary}</h2><p>{props.motionInfo.detail}</p></>
      : phase === 'chooseRow' ? <><h2>{isMyRowChoice(data) ? '牌太小，选择收行。' : playerName(data.roomData.pendingChoice?.playerID ?? '', data.roomData.players) + '正在收行'}</h2>
      <p>{data.roomData.pendingChoice?.card} 小于所有行尾，后续入列等待选择。</p>
      {isMyRowChoice(data) && <div className="sn-choice-preview"><NumberCard value={data.roomData.pendingChoice?.card ?? 1} compact /><span><Bull size={24} /><b>{selectedRow == null ? '?' : '+' + (data.roomData.pendingChoice?.rowPenalties[selectedRow] ?? 0)}</b><small>{selectedRow == null ? '点击牌桌选择一行' : '收取 ' + rowLetters[selectedRow] + ' 行'}</small></span></div>}</>
      : phase === 'selecting' ? <><h2>{self?.locked ? '已锁定，等待亮牌。' : selectedCard == null ? '选一张，藏住心思。' : '确认锁定这张牌？'}</h2>
        <p>{self?.locked ? '其他玩家的选择仍然保密。' : selectedCard == null ? '先选择手牌，再确认锁定。' : preview < 0 ? '按当前牌桌，需要主动选择收行。' : '按当前牌桌，预计进入 ' + rowLetters[preview] + ' 行。'}</p>
        <div className="sn-selection-preview">{selectedCard == null ? <CardBack /> : <NumberCard value={selectedCard} />}<div><b>{selectedCard ?? '—'}</b><span>{selectedCard == null ? '尚未选择' : bullheads(selectedCard) + ' 牛头'}</span></div></div>
        <p className="sn-forecast-note"><CircleHelp size={14} />其他玩家更小的牌可能先改变行尾。</p></>
      : <><h2>{phase === 'waiting' ? '正在同步牌桌。' : phase === 'revealing' ? '所有人的牌公开了。' : '这一局已经完成。'}</h2><p>{phase === 'revealing' ? '按数字从小到大，依次入列。' : phase === 'waiting' ? '等待房间同步当前手牌。' : '累计牛头越少，排名越高。'}</p></>}
  </GameActionPanel>;
}

export function Play({ session, data, onLeave, onStartNextMatch, startNextMatchPending }: {
  session: SixNimmtSession; data: GameSnapshot; onLeave: () => void;
  onStartNextMatch: () => void; startNextMatchPending: boolean;
}) {
  const matchMobile = useMatchViewport().width < 768;
  const [selectedCard, setSelectedCard] = useState<number>(), [selectedRow, setSelectedRow] = useState<number>();
  const [panel, setPanel] = useState<'rules' | 'scores' | 'log' | 'style'>(), [reviewing, setReviewing] = useState(false);
  const [style, setStyle] = useState<PlayStyle>(storedPlayStyle);
  const key = turnKey(data), phase = data.roomData.gameStatus;
  const motion = usePlayMotion(data, style, session.connection.status === 'connected', session.connection.epoch?.current ?? 0);
  const enabled = session.connection.status === 'connected' && !session.pending && !motion.active && !motion.pending;
  const turnCountdown = useCountdown(data.roomData.turnDeadline), revealCountdown = useCountdown(data.roomData.revealDeadline), roundCountdown = useCountdown(data.roomData.roundTransitionDeadline);
  const countdown = phase === 'revealing' ? revealCountdown : turnCountdown;
  const self = data.playerData[data.playerId], countdownActive = phase === 'selecting' || phase === 'revealing' || isMyRowChoice(data);
  const hand = useMemo(() => [...data.privateData.hand].sort((a, b) => a - b), [data.privateData.hand]);
  useEffect(() => { setSelectedCard(data.privateData.lockedCard); setSelectedRow(undefined); setReviewing(false); }, [key, data.privateData.lockedCard]);
  useEffect(() => { if (data.privateData.lockedCard != null) setSelectedCard(data.privateData.lockedCard); else if (self?.locked) setSelectedCard(undefined); }, [data.privateData.lockedCard, self?.locked]);
  useEffect(() => { setSelectedRow(undefined); }, [data.roomData.pendingChoice?.card, data.roomData.pendingChoice?.playerID]);
  const lock = () => { if (selectedCard == null) return; motion.stop(); motion.captureLock(selectedCard); session.submit('game_lock_card', { card: selectedCard }); };
  const unlock = () => { session.submit('game_unlock_card'); };
  const chooseRow = () => { if (selectedRow != null) { motion.stop(); session.submit('game_choose_row', { rowIndex: selectedRow }); } };
  const showResults = () => { motion.stop(); setReviewing(false); };
  const motionInfo = motion.active ? {
    summary: playerName(motion.active.placement.playerID, data.roomData.players) + (motion.notice && motion.active.placement.kind !== 'place' ? ' · 收行 +' + motion.active.placement.penalty + ' 牛头' : ' · 出牌 ' + motion.active.placement.card),
    detail: motion.active.stage === 'collect' ? '旧牌先归拢，再收走。' : motion.active.stage === 'land' ? '本张已落位，稍后继续下一张。' : '将 ' + motion.active.placement.card + ' 放入 ' + rowLetters[motion.active.placement.rowIndex] + ' 行。',
    penalty: motion.active.placement.kind !== 'place' ? motion.active.placement.penalty : undefined,
  } : undefined;
  const actions: ActionProps = { data, selectedCard, selectedRow, enabled, onLock: lock, onUnlock: unlock, onChooseRow: chooseRow, onRules: () => setPanel('rules'), onResults: showResults, onSkipMotion: motion.active || motion.pending ? motion.stop : undefined, motionInfo };
  if ((phase === 'roundEnd' || phase === 'end') && !reviewing && !motion.active && !motion.pending) return <Results data={data} enabled={enabled} countdown={roundCountdown} onExit={onLeave} onReview={() => setReviewing(true)} onNextRound={() => session.submit('game_next_round')} onRematch={onStartNextMatch} rematchPending={startNextMatchPending} />;
  const summary = motionInfo?.summary ?? (phase === 'selecting' ? self?.locked ? '已锁定，等待亮牌' : selectedCard == null ? '选择1张手牌' : '已选 ' + selectedCard
    : isMyRowChoice(data) ? '小牌 ' + data.roomData.pendingChoice?.card + '，选择收行'
      : phase === 'revealing' ? '统一亮牌' : phase === 'chooseRow' ? '等待玩家收行' : phase === 'waiting' ? '正在同步牌桌' : '查看终局牌桌');
  const detail = motionInfo?.detail ?? (phase === 'selecting' ? self?.locked ? data.roomData.lockedPlayerIDs.length + '/' + data.roomData.playerOrder.length + ' 人已锁定' : selectedCard == null ? '先选牌，再确认' : bullheads(selectedCard) + ' 牛头 · 预计落点非最终结果'
    : isMyRowChoice(data) ? selectedRow == null ? '点击 A–D 行选择' : '收取 ' + rowLetters[selectedRow] + ' 行，+' + (data.roomData.pendingChoice?.rowPenalties[selectedRow] ?? 0) + ' 牛头'
      : phase === 'chooseRow' ? playerName(data.roomData.pendingChoice?.playerID ?? '', data.roomData.players) : '从小到大，依次入列');
  const dock = <footer className="sn-mobile-dock"><div><b className={motionInfo?.penalty != null ? 'sn-motion-notice' : undefined} data-sn-penalty={motionInfo?.penalty}>{summary}</b><small>{detail}</small></div><MainAction {...actions} /></footer>;
  const chooseStyle = (next: PlayStyle) => { setStyle(next); try { localStorage.setItem(styleStorageKey, next); } catch { /* Optional local preference. */ } setPanel(undefined); };
  const replay = () => { setPanel(undefined); motion.replay(); };
  return <GameMatchViewport className={'sn-play-match sn-style-' + style} actions={matchMobile ? dock : undefined} topbar={<GameMatchTopbar
    onBack={onLeave} backLabel="离开对局" kicker="6 NIMMT! · 经典 66 分制"
    title={'第 ' + data.roomData.roundNo + ' 局 · 第 ' + data.roomData.turnNo + ' / 10 轮'}
    status={countdownActive && countdown ? <GameMobileTopbarCountdown>{countdown}</GameMobileTopbarCountdown> : undefined}
    actions={[{ id: 'result', label: '打开记分板', onAction: () => setPanel('scores'), icon: <Trophy size={18} /> }, { id: 'rules', label: '玩法速查', onAction: () => setPanel('rules'), icon: <BookOpen size={18} /> }]} />}>
    <div ref={motion.root} className="sn-play" data-testid="sixnimmt-play" data-game-play-content data-game-match-flow="column" data-sn-style={style} data-sn-motion-active={!!motion.active} data-sn-stage={motion.active?.stage} data-sn-placement-card={motion.active?.placement.card} data-sn-active-card={motion.active?.stage === 'flight' ? motion.active.placement.card : undefined}>
      <GameMatchLayout variant="table" preserve><main className="sn-game-layout">
        <div className="sn-table-column" data-game-layout-region="board" data-game-region-priority="essential" data-game-region-label="棋盘">
          <PlayerBar data={data} scores={motion.presentedScores} />
          <section className="sn-board-region" aria-label="公共牌桌与入列顺序">
            <div className="sn-board-band"><ResolutionQueue data={data} active={motion.active} completedCards={motion.completedCards} /></div>
            <Table data={data} rows={motion.presentedRows ?? data.roomData.rows} selectedCard={selectedCard} selectedRow={selectedRow} onSelectRow={setSelectedRow} active={motion.active} />
          </section>
          <section className="sn-hand-panel" aria-label="你的手牌">
            <header><div><Hand size={16} /><h2>你的手牌</h2><span>{hand.length}</span></div><nav>
              <ActionButton onClick={() => setPanel('style')} aria-label="切换对局风格"><Palette size={16} /><span>风格 {style.toUpperCase()}</span></ActionButton>
              <ActionButton onClick={() => setPanel('log')} aria-label="查看出牌记录"><History size={18} /></ActionButton>
            </nav></header>
            <GameHorizontalRail name="sixnimmt-hand" label="手牌浏览" activeID={String(selectedCard ?? '')} itemIDs={hand.map(String)} itemAttribute="data-sn-hand-card" className="sn-hand-rail" railClassName="sn-hand-cards" reduced={motion.reduced}>
              {hand.map(card => <div key={card} data-sn-hand-card={card}><NumberCard value={card} selected={selectedCard === card} disabled={!enabled || phase !== 'selecting' || !!self?.locked || !data.privateData.legalCards.includes(card)} onClick={() => setSelectedCard(current => current === card ? undefined : card)} /></div>)}
              {!hand.length && <div className="sn-hand-empty"><Check size={20} />本局手牌已出完。</div>}
            </GameHorizontalRail>
          </section>
        </div>
        {!matchMobile && <aside className="sn-game-aside" aria-label="当前行动"><ActionPanel {...actions} />
          <section className="sn-event-panel" data-game-scroll-region="sixnimmt-activity" aria-label="牌桌动态"><header><h3>牌桌动态</h3><ActionButton onClick={() => setPanel('log')} aria-label="查看全部出牌记录"><History size={18} /></ActionButton></header>
            {data.roomData.activityLog.slice(-4).reverse().map(item => <article key={item.id}><span>{item.card ?? '·'}</span><div><p>{item.summary || item.kind}</p><small>第 {item.turnNo} 轮</small></div>{!!item.penalty && <b>+{item.penalty}</b>}</article>)}
            {motion.canReplay && <ActionButton onClick={replay}><PlayIcon size={15} />回放上一轮入列</ActionButton>}
          </section>
        </aside>}
      </main></GameMatchLayout>
      {session.feedback && <div className="sn-game-toast" role="alert">{session.feedback}</div>}
      <Effects ref={motion.effects} style={style} reduced={motion.reduced} />
      {panel === 'style' && <Dialog title="对局风格" onClose={() => setPanel(undefined)} className={'sn-match-dialog sn-style-' + style}>
        <p>风格选择只影响本机显示。</p><div className="sn-style-options">{(['b', 'c'] as const).map(option => <button type="button" key={option} className={'sn-style-option sn-style-' + option} aria-pressed={style === option} onClick={() => chooseStyle(option)}><Palette size={25} /><b>{styleNames[option]}</b><span>{option === 'b' ? '滑动手牌 · 霓虹拖尾与能量粒子' : '牧场卡牌 · 弹跳落牌与牧场纸屑'}</span>{style === option && <Check size={18} />}</button>)}</div>
      </Dialog>}
{panel === 'scores' && <Dialog title="记分板 · 牛头越少越好"
      contentLayout="stack"
      onClose={() => setPanel(undefined)} className={'sn-match-dialog sn-style-' + style}>
      <div className="sn-score-dialog">{[...data.roomData.playerOrder]
        .sort((a, b) => (motion.presentedScores?.[a]?.totalPenalty ?? data.playerData[a]?.totalPenalty ?? 0)
          - (motion.presentedScores?.[b]?.totalPenalty ?? data.playerData[b]?.totalPenalty ?? 0))
        .map(id => <div key={id} data-sn-dialog-score={id}><PlayerAvatar
          name={playerName(id, data.roomData.players)}
          avatar={data.roomData.players[id]?.avatar}
          ai={data.roomData.players[id]?.ai} size={35} />
          <b>{playerLabel(id, data.roomData.players)}</b>
          <span>本局 +{motion.presentedScores?.[id]?.roundPenalty ?? data.playerData[id]?.roundPenalty ?? 0}</span>
          <BullScore value={motion.presentedScores?.[id]?.totalPenalty ?? data.playerData[id]?.totalPenalty ?? 0} /></div>)}</div>
      <p className="sn-note">66 分只在完整 10 轮结束后判断；累计牛头最少者获胜。</p>
    </Dialog>}{panel === 'log' && <Dialog title="出牌记录" wide
      onClose={() => setPanel(undefined)} className={'sn-match-dialog sn-style-' + style}>
      <ol className="sn-log-list">{data.roomData.activityLog.slice().reverse().map(item =>
        <li key={item.id}><span>{item.card ?? '·'}</span><div>
          <p>{item.summary || item.kind}</p><small>第 {item.roundNo} 局 · 第 {item.turnNo} 轮
            {item.rowIndex != null && ` · ${rowLetters[item.rowIndex]} 行`}
            {item.automationKind === 'ai' ? ' · AI 操作'
              : item.automationKind === 'timeout' ? ' · 超时托管' : ''}</small></div>
          {!!item.penalty && <b>+{item.penalty}</b>}</li>)}</ol>
      {motion.canReplay && <ActionButton onClick={replay}><PlayIcon size={15} />回放上一轮入列</ActionButton>}
      {!data.roomData.activityLog.length && <div className="sn-empty">
        <History size={30} /><h3>还没有出牌记录。</h3>
        <p>所有人锁定第一张牌后，这里会展示公开结果。</p></div>}
    </Dialog>}{panel === 'rules' && <Dialog title="牌桌上的规则速查"
      contentLayout="stack"
      onClose={() => setPanel(undefined)} className={'sn-match-dialog sn-style-' + style}>
      <div className="sn-quick-rules">{[
        ['1', '所有人先选一张牌', '锁定后自动公开，再从最小数字开始处理。'],
        ['2', '去往最接近的行尾', '只能比行尾大；在可选行中找最大行尾。'],
        ['6', '第六张，收走前五张', '收取牌上的牛头计入罚分，自己的牌成为新行首。'],
        ['!', '比所有行尾都小？', '自己选择一行收走，再用自己的牌开始新行。'],
      ].map(item => <div key={item[0]}><span>{item[0]}</span><section>
        <b>{item[1]}</b><p>{item[2]}</p></section></div>)}</div>
      <div className="sn-point-legend">{[23, 25, 30, 44, 55].map(value =>
          <span key={value}><NumberCard value={value} compact />
            <small>{bullheads(value)} 牛头</small></span>)}</div>
      <p className="sn-note">每局 10 轮。经典模式在局末有人累计达到或超过 66 牛头时结束。</p>
    </Dialog>}
    </div></GameMatchViewport>;
}
