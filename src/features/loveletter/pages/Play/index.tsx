import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowDown, ArrowLeft, ArrowRight, BookOpen, Check, EyeOff, Flag, Flower2, Heart, History, Info, LockKeyhole, Plus, RotateCcw, Shield } from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameBoardActionLayout, GameActionPanel } from '@/components/GameUI/GameBoardActionLayout';
import { GameHorizontalRail } from '@/components/GameUI/GameHorizontalRail';
import { GameMatchViewport } from '@/components/GameUI/GameMatchViewport';
import { GameMatchTopbar } from '@/components/GameUI/GameMatchTopbar';
import { GameMobileTopbarCountdown } from '@/components/GameUI/GameMobileTopbar';
import { ResponsiveDialog, type ResponsiveDialogProps } from '@/components/GameUI/ResponsiveDialog';
import { useGameViewport } from '@/components/GameUI/GameViewport';
import { Hearts } from '../../components/Card';
import { GardenCard as PlayingCard, GardenPortrait as Portrait, GardenRoleIcon } from '../../components/GardenCard';
import { GameAvatar } from '@/components/GameUI/GameAvatar';
import { useLoveLetterPlayUI } from '../../hooks/useLoveLetterPlayUI';
import type { LoveLetterSession } from '../../hooks/useLoveLetterSession';
import { isMyTurn, publicCardCount } from '../../model/selectors';
import { playerLabel, playerName, type GameSnapshot } from '../../model/session';
import { ROLES, role } from '../../model/roles';
import { Results } from '../Results';
import { Effects } from './Effects';
import { usePresentation } from './usePresentation';
import styles from './index.module.less';

function Dialog({ className = '', onClose = () => {}, ...props }: Omit<ResponsiveDialogProps, 'onClose'> & { onClose?: () => void }) {
  return <ResponsiveDialog {...props} onClose={onClose} themeClassName={styles.theme} className={`${styles.dialog} ${className}`} />;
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
const actionText = (data: GameSnapshot) => {
  if (!data.playerData[data.playerId]?.alive) return '静候这一轮心意的归属';
  if (!isMyTurn(data)) return `${playerLabel(data.roomData.currentPlayer, data.roomData.players)} 正在斟酌`;
  if (data.roomData.gameStatus === 'draw') return '该你了，先收一封来信';
  if (data.roomData.gameStatus === 'chancellor') return '大臣：留一封，其余沉底';
  return '该你传递心意啦';
};

export function Play({ session, data, onLeave, onStartNextMatch, startNextMatchPending }: {
  session: LoveLetterSession; data: GameSnapshot; onLeave: () => void;
  onStartNextMatch: () => void; startNextMatchPending: boolean;
}) {
  const mobile = useGameViewport().width < 768;
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const ui = useLoveLetterPlayUI(session, data);
  const phase = data.roomData.gameStatus, myTurn = isMyTurn(data);
  const enabled = session.connection.status === 'connected' && !session.pending;
  const active = enabled && myTurn;
  const countdown = useCountdown(data.roomData.turnDeadline);
  const roundCountdown = useCountdown(data.roomData.roundTransitionDeadline);
  const motions = usePresentation(data, session.connection.status === 'connected', session.connection.epoch.current);
  const self = data.playerData[data.playerId], hand = data.privateData.hand ?? [];
  const opponents = data.roomData.playerOrder.filter(id => id !== data.playerId);
  const selectedRole = ui.selectedCard ? role(ui.selectedCard.rank) : undefined;
  const forcedCountess = hand.some(card => card.rank === 8) && hand.some(card => card.rank === 5 || card.rank === 7);
  const dragAt = useRef<{ cardID: string; time: number }>();
  const chooseCard = (card: typeof hand[number], open = false) => {
    if (active && phase === 'play') ui.chooseCard(card, open);
  };
  const proceed = () => {
    if (!active || phase !== 'play' || !ui.selectedCard) return;
    if (ui.canSubmit && ui.selectedCard.rank !== 9) ui.submitCard();
    else ui.setPanel('action');
  };
  const primary = <ActionButton variant={selectedRole?.rank === 9 ? 'danger' : 'primary'}
    pending={!!session.pending} disabled={!active || phase === 'play' && !ui.selectedCard || !['draw', 'play', 'chancellor'].includes(phase)}
    onClick={() => phase === 'draw' ? session.submit('game_draw_card') : phase === 'chancellor' ? ui.setPanel('chancellor') : proceed()}>
    {phase === 'draw' && myTurn ? '摸一封来信' : phase === 'chancellor' && myTurn ? '选择保留牌'
      : !myTurn ? '等待对手行动' : selectedRole ? `打出${selectedRole.name}` : '选择一张手牌'}<ArrowRight size={17} />
  </ActionButton>;
  const actionPanel = <ActionPanel data={data} enabled={enabled} active={active} selectedRole={selectedRole} ui={ui}  />;
  const confirm = <ActionButton variant={selectedRole?.rank === 9 ? 'danger' : 'primary'}
    pending={!!session.pending} disabled={!active || !ui.canSubmit} onClick={ui.submitCard}>
    {selectedRole?.rank === 9 ? '确认弃掉公主并出局' : `确认打出${selectedRole?.name ?? '所选牌'}`}<ArrowRight size={16} />
  </ActionButton>;
  const ended = phase === 'roundEnd' || phase === 'end';
  return <div ref={root} className={`${styles.scene} ${styles.theme}`}>
    {ended && !ui.reviewing ? <Results data={data} enabled={enabled} countdown={roundCountdown}
      onExit={onLeave} onReview={() => ui.setReviewing(true)} onNextRound={() => session.submit('game_next_round')}
      onRematch={onStartNextMatch} rematchPending={startNextMatchPending} />
      : <GameMatchViewport variant="table" topbar={<GameMatchTopbar onBack={onLeave} backLabel="离开对局"
        title={<span className={styles.brand} aria-label={`花园来信，第 ${data.roomData.roundNo} 轮，目标 ${data.roomData.goal} 枚好感`}>
          <span>Love Letter<Heart size={11} fill="currentColor" /></span><small>花园来信 · 第 {data.roomData.roundNo} 轮</small></span>}
        status={!ended && myTurn && countdown ? <GameMobileTopbarCountdown>{countdown}</GameMobileTopbarCountdown> : undefined}
        actions={[{ id: 'activity', label: '公开记录', onAction: () => ui.setPanel('log'), icon: <History size={20} /> },
          ]} />}>
        <div className={`ll-play ${styles.play}`} data-testid="loveletter-play" data-game-play-content>
          {session.feedback && <div className={styles.toast} role="alert">{session.feedback}</div>}
          <GameBoardActionLayout variant="sidebar" label="花园牌桌与行动" actionBudget={{ normal: 112, compact: 96 }}
            board={<div className={styles.boardContainer}><div className={styles.board} data-ll-board>
              <div className={styles.opponentBar}>
                <GameHorizontalRail name="loveletter-seats" label="对手席位，可左右滑动或使用方向键浏览"
                  activeID={ui.targetPlayerID || data.roomData.currentPlayer} itemIDs={opponents} reduced={!!reduced}
                  railClassName={`${styles.opponents} ${opponents.length <= 2 ? styles.few : ''}`}>
                  {opponents.map(id => {
                    const player = data.playerData[id], roomPlayer = data.roomData.players[id];
                    const target = active && !!ui.selectedCard && ui.legalTargets.includes(id);
                    const latest = motions.filter(item => item.target === id || item.actor === id).at(-1);
                    return <button type="button" key={id} data-game-rail-item={id} data-ll-player={id}
                      className={`${styles.seat} ${data.roomData.currentPlayer === id ? styles.current : ''} ${!player?.alive ? styles.out : ''} ${target ? styles.target : ''} ${ui.targetPlayerID === id ? styles.targeted : ''}`}
                      aria-label={`${target ? '选择' : '查看'}${playerLabel(id, data.roomData.players)}${target ? '' : '信息'}`}
                      aria-pressed={target ? ui.targetPlayerID === id : undefined}
                      onClick={() => target ? ui.setTargetPlayerID(id) : ui.openPlayer(id)}>
                      <span className={styles.avatar}><GameAvatar name={playerName(id,data.roomData.players)} avatar={roomPlayer?.avatar} ai={roomPlayer?.ai} size={38}
                        renderFallback={() => <Portrait rank={[1,2,9,3,4,5][(roomPlayer?.seatIndex ?? 0) % 6]} />} />
                        {player?.protected ? <i><Shield size={12} /></i> : player?.alive && <i className={styles.handCount}>{player?.handCount ?? 0}</i>}</span>
                      <span className={styles.seatInfo}><strong>{playerName(id, data.roomData.players)}{roomPlayer?.ai && <em>AI</em>}</strong>
                        <Hearts value={player?.favors} total={data.roomData.goal} />
                        <small>{!player?.alive ? '本轮出局' : player?.protected ? '侍女保护中' : target ? '点击选择目标'
                          : data.roomData.currentPlayer === id ? '正在行动' : `${player?.handCount ?? 0} 张手牌`}</small></span>
                      {latest && <span key={latest.id} className={styles.seatEvent}>{latest.kind === 'hit' ? '猜中了' : latest.kind === 'miss' ? '未猜中' : latest.kind === 'out' ? '本轮出局' : ''}</span>}
                    </button>;
                  })}
                </GameHorizontalRail>
                {opponents.length > 2 && <span className={styles.browse}>左右滑动查看 {opponents.length} 位对手</span>}
              </div>
              <section className={styles.table} aria-label="花园牌桌" data-ll-table data-game-scroll-region="loveletter-table" data-game-scroll-axis="y">
                <Flower2 className={styles.flowerOne} size={48} strokeWidth={1} /><Flower2 className={styles.flowerTwo} size={30} strokeWidth={1} />
                <button type="button" className={styles.activity} onClick={() => ui.setPanel('log')}><History size={14} /><span>{data.roomData.lastData?.summary || '每封来信，都藏着线索。'}</span><ArrowRight size={14} /></button>
                <div className={styles.deckScene}>
                  <button type="button" data-ll-deck className={`${styles.deck} ${active && phase === 'draw' ? styles.canDraw : ''}`}
                    onClick={() => active && phase === 'draw' ? session.submit('game_draw_card') : ui.setPanel('clues')}
                    aria-label={active && phase === 'draw' ? '从牌堆摸一张' : '查看牌堆与公开线索'}>
                    <span className={styles.envelopeUnder} /><span className={styles.envelope}><span className={styles.flap} /><i><Heart size={20} fill="currentColor" /></i></span>
                    {active && phase === 'draw' && <small>轻点摸牌</small>}
                  </button>
                  <button type="button" className={styles.deckCount} onClick={() => ui.setPanel('clues')} aria-label="查看牌堆与公开线索">
                    <b>{data.roomData.deckCount}</b><span>封来信<br />还在路上</span></button>
                </div>
                <footer><span><LockKeyhole size={12} />封存 {data.roomData.reserveCount} 张</span><span>{Object.values(data.playerData).filter(player => player.alive).length} 人在本轮</span></footer>
              </section>
              <div className={styles.prompt} aria-live="polite"><h2><i />{actionText(data)}</h2>
                <p>{phase === 'chancellor' ? '在私密面板选择保留牌与沉底顺序' : !myTurn ? '留意对手出牌，新的线索正在出现'
                  : phase === 'draw' ? '摸一张，再从两张手牌中打出一张' : '打出一张，留住一张秘密'}</p></div>
              <section className={`ll-hand ${styles.hand}`} aria-label="你的手牌" data-ll-hand data-game-scroll-region="loveletter-hand" data-game-scroll-axis="y">
                <header><div><h2>你的来信 <small><LockKeyhole size={11} />仅你可见</small></h2></div>
                  <Hearts value={self?.favors} total={data.roomData.goal} />
                  <span className={styles.favor}>{self?.favors ?? 0}<small> / {data.roomData.goal}</small></span></header>
                <div className={`ll-hand-cards ${styles.cards}`}>
                  {self?.alive ? hand.slice(0, 2).map((card, index) => <motion.div key={card.cardID} className={styles.cardWrap}
                    initial={false} animate={{ y: reduced ? 0 : ui.selectedCardID === card.cardID ? -12 : 0,
                      rotate: reduced || hand.length === 1 || ui.selectedCardID === card.cardID ? 0 : index === 0 ? -3 : 3 }}
                    transition={{ duration: .18, ease: 'easeOut' }}
                    drag={active && phase === 'play' && data.privateData.legalCardIDs.includes(card.cardID) ? 'y' : false}
                    dragConstraints={{ top: 0, bottom: 0 }} dragElastic={reduced ? 0 : .16}
                    dragTransition={{ bounceStiffness: 280, bounceDamping: 24 }}
                    onDragEnd={(_, info) => { if (info.offset.y < -48) { dragAt.current = {cardID:card.cardID,time:Date.now()}; chooseCard(card,true); } }}>
                    <PlayingCard card={card} newlyDrawn={index === hand.length - 1 && hand.length > 1 && data.roomData.lastData?.kind === 'draw' && data.roomData.lastData.playerID === data.playerId} selected={ui.selectedCardID === card.cardID}
                      disabled={!active || phase !== 'play' || !data.privateData.legalCardIDs.includes(card.cardID)} onClick={() => { if (dragAt.current?.cardID !== card.cardID || Date.now() - dragAt.current.time > 250) chooseCard(card); }} />
                  </motion.div>) : <div className={styles.eliminated}><Flag size={24} /><h3>这一轮，先静观其变。</h3><p>下一轮会重新收到一封来信。</p></div>}
                </div>
              </section>
            </div></div>}
            actions={<GameActionPanel name="loveletter-action" label="出牌选择" className={styles.actions}
              primary={ended ? <ActionButton variant="primary" onClick={() => ui.setReviewing(false)}>返回结算<ArrowRight size={16} /></ActionButton> : <div className={styles.primaryRow} data-ll-primary-row><ActionButton className={styles.referenceButton} aria-label="角色速查" onClick={() => ui.setPanel('reference')}><BookOpen size={20} /></ActionButton>{primary}</div>}>
              {mobile ? <div className={styles.hint}><span>{forcedCountess ? '与王子或国王同持，必须打出伯爵夫人' : selectedRole?.short || '轻触选牌，也可以向上滑动选择'}</span>
                <button type="button" onClick={() => ui.selectedCard ? ui.clearSelection() : ui.setPanel('log')}>{ui.selectedCard ? '重选' : <><History size={13} />记录</>}</button></div>
                : <>{actionPanel}<Clues data={data} onReference={() => ui.setPanel('reference')} /></>}
            </GameActionPanel>} />
        </div>
      </GameMatchViewport>}
    <Effects motions={motions} root={root} self={data.playerId} />
    {ui.panel === 'action' && ui.selectedCard && !ended && <Dialog title="写下你的选择" className="ll-action-sheet" onClose={ui.clearSelection} footer={confirm}>{actionPanel}</Dialog>}
    {ui.panel === 'reference' && <ReferenceDialog onClose={() => ui.setPanel(undefined)} />}
    {ui.panel === 'clues' && <Dialog title="每一张公开的信，都是线索" onClose={() => ui.setPanel(undefined)}><Clues data={data} full onReference={() => ui.setPanel('reference')} /></Dialog>}
    {ui.panel === 'log' && <Dialog title="庭院动态 · 本轮公开记录" onClose={() => ui.setPanel(undefined)}>
      <p className="ll-private-note"><LockKeyhole size={14} />秘密查看与比牌的具体牌值只对相关玩家可见。</p>
      <ol className="ll-log-list">{data.roomData.activityLog.filter(item => item.roundNo === data.roomData.roundNo).map((item, index) => <li key={item.id}>
        <span>{String(index + 1).padStart(2, '0')}</span><p><b>{playerLabel(item.playerID, data.roomData.players)}</b>{item.summary || item.kind}{item.automatic && <small>超时托管</small>}</p></li>)}</ol>
    </Dialog>}
    {ui.panel === 'player' && <PlayerDialog data={data} playerID={ui.playerID} onClose={() => ui.setPanel(undefined)} />}
    {ui.panel === 'private' && ui.privateEffect && <Dialog title="只给你看的秘密" className="ll-secret-dialog" placement="center" onClose={ui.closePrivateEffect}
      footer={<ActionButton variant="primary" onClick={ui.closePrivateEffect}>记住了，收起秘密<EyeOff size={16} /></ActionButton>}>
      <div className="ll-secret"><p><LockKeyhole size={14} />不会向其他玩家公开</p>
        {ui.privateEffect.targetRank != null && <motion.div className={styles.reveal} key={ui.privateEffect.effectID}
          initial={reduced ? false : { rotateY: 85, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ duration: .36 }}><PlayingCard rank={ui.privateEffect.targetRank} /></motion.div>}
        <h3>{ui.privateEffect.kind === 'baron' ? '男爵完成了秘密比较' : '神父看见了这封信'}</h3><p>{ui.privateEffect.summary}{ui.privateEffect.actorRank != null && ` 你的手牌点数为 ${ui.privateEffect.actorRank}。`}</p>
      </div></Dialog>}
    {ui.panel === 'chancellor' && phase === 'chancellor' && myTurn && <Dialog title="大臣 · 留一封，其余沉底" wide dismissible={false}
      footer={<ActionButton variant="primary" pending={!!session.pending} disabled={!ui.keepCardID || !active} onClick={ui.settleChancellor}>保留所选，确认沉底<ArrowDown size={16} /></ActionButton>}>
      <p className="ll-private-note"><LockKeyhole size={14} />仅你可见。选择保留牌，其余按显示顺序放回牌堆底。</p>
      <div className="ll-chancellor-cards">{hand.map(card => <PlayingCard key={card.cardID} card={card} selected={ui.keepCardID === card.cardID} onClick={() => ui.setKeepCardID(card.cardID)} label={`保留${role(card.rank).name}`} />)}</div>
      {!!ui.keepCardID && <div className="ll-bottom-order"><span>较早摸到 → 最后摸到</span><div>{ui.bottomCards.map(card => <b key={card.cardID}>{card.rank} · {role(card.rank).name}</b>)}</div>
        {ui.bottomCards.length > 1 && <button type="button" onClick={() => ui.setReverseBottom(!ui.reverseBottom)}><RotateCcw size={15} />交换沉底顺序</button>}</div>}
    </Dialog>}
  </div>;
}

function ActionPanel({
  data,
  active,
  enabled,
  selectedRole,
  ui,
}: {
  data: GameSnapshot;
  active: boolean;
  enabled: boolean;
  selectedRole?: ReturnType<typeof role>;
  ui: ReturnType<typeof useLoveLetterPlayUI>;
}) {
  const phase = data.roomData.gameStatus;
  if (!active) return <div className="ll-waiting"><span className="ll-eyebrow">下一封来信</span>
    <Portrait rank={data.roomData.players[data.roomData.currentPlayer]?.seatIndex ?? 0} />
    <h2>{phase === 'end' ? '正在查看终局牌桌'
      : `${playerLabel(data.roomData.currentPlayer, data.roomData.players)} 正在斟酌`}</h2>
    <p>留意对手出牌，新的线索正在出现。</p>
    <span>· · ·</span></div>;
  if (phase === 'draw') return <><span className="ll-eyebrow">收到来信</span>
    <h2>轮到你，先摸一张。</h2><p>摸一张牌，再从手中的两张里选一张打出。</p>
    <div className="ll-draw-illustration"><Heart size={40} /><Plus size={28} /></div>
</>;
  if (phase === 'chancellor') return <><span className="ll-eyebrow">CHANCELLOR</span>
    <h2>留下一封最合适的。</h2><p>大臣的候选牌只对你可见，请在私密面板完成选择。</p></>;
  if (!ui.selectedCard || !selectedRole) return <><span className="ll-eyebrow">轮到你啦</span>
    <h2>该你传递心意啦</h2><p>选一张手牌打出，把另一张身份留作秘密。</p>
    <div className="ll-turn-steps"><span><i>1</i>选择手牌</span>
      <span><i>2</i>按需选择目标</span><span><i>3</i>确认出牌</span></div>
    <div className="ll-quote"><Flower2 size={21} /><p>“留在手里的，<br />才是你真正的心意。”</p></div></>;
  return <><div className="ll-action-title"><span className="ll-eyebrow">传递这封心意</span>
    <button type="button" onClick={ui.clearSelection}>重选</button></div>
    <h2><i>{selectedRole.rank}</i>{selectedRole.name}<small>{selectedRole.verb}</small></h2>
    <p>{selectedRole.effect}</p>
    {ui.requiresTarget && <div className="ll-targets"><label>01 · 选择目标</label>
      <div>{data.roomData.playerOrder.map(id => {
        const value = data.playerData[id];
        const legal = active && ui.legalTargets.includes(id);
        return <button key={id} type="button" disabled={!legal || !enabled}
          className={ui.targetPlayerID === id ? 'active' : ''}
          onClick={() => ui.setTargetPlayerID(id)}>
          <span>{playerLabel(id, data.roomData.players)}{id === data.playerId && '（自己）'}</span>
          {!value?.alive ? <small>已出局</small> : value.protected
            ? <Shield size={12} /> : ui.targetPlayerID === id && <Check size={13} />}</button>;
      })}</div></div>}
    {selectedRole.rank === 1 && ui.legalTargets.length > 0 && ui.targetPlayerID
      && <div className="ll-guesses"><label>02 · 猜测角色</label><div>
        {data.privateData.guardGuessRanks.map(rankValue =>
          <button type="button" key={rankValue}
            className={ui.guessRank === rankValue ? 'active' : ''}
            onClick={() => ui.setGuessRank(rankValue)}>
            <b>{rankValue}</b><span>{role(rankValue).name}</span><GardenRoleIcon rank={rankValue} /></button>)}</div>
        <small>不能猜卫兵；密探（0）可以被猜中。</small></div>}
    {[1, 2, 3, 7].includes(selectedRole.rank) && !ui.legalTargets.length
      && <div className="ll-action-notice"><Info size={14} />
        所有其他玩家均受保护或已出局；可以打出，但不产生效果。</div>}
    {selectedRole.rank === 9 && <div className="ll-action-notice danger">
      <Flag size={15} />弃掉公主会立即出局，这个选择无法撤回。</div>}
    <div className="ll-action-confirm"><p>{ui.canSubmit
      ? selectedRole.rank === 1 && ui.targetPlayerID
        ? `向 ${playerLabel(ui.targetPlayerID, data.roomData.players)} 猜测「${role(ui.guessRank ?? 0).name}」`
        : `确认打出「${selectedRole.name}」`
      : ui.requiresTarget && !ui.targetPlayerID ? '请先选择一位有效目标' : '完成所需选择后再确认'}</p></div></>;
}

function Clues({
  data,
  full,
  onReference,
}: {
  data: GameSnapshot;
  full?: boolean;
  onReference: () => void;
}) {
  return <section className="ll-clues"><header><h3>公开线索</h3>
    <span>公开 / 总张数</span></header><div>{ROLES.map(item =>
      <button type="button" key={item.rank} onClick={onReference}>
        <b>{item.rank}</b><span>{item.name}</span>
        <small><strong>{publicCardCount(data, item.rank)}</strong> / {item.count}</small>
      </button>)}</div><p><Info size={11} />统计公开弃牌与两人局公开移出牌。</p>
    {full && !!data.roomData.burnCards.length && <aside><span>公开移出：</span>
      {data.roomData.burnCards.map(card =>
        <b key={card.cardID}>{card.rank} {role(card.rank).name}</b>)}</aside>}
  </section>;
}

function ReferenceDialog({ onClose }: { onClose: () => void }) {
  const [detail, setDetail] = useState<number>();
  const content: ReactNode = detail == null
    ? <div className="ll-reference-grid">{ROLES.map(item =>
      <button type="button" key={item.rank} onClick={() => setDetail(item.rank)}>
        <Portrait rank={item.rank} /><span><b>{item.rank} · {item.name}</b>
          <small>{item.short}</small></span><i>×{item.count}</i></button>)}</div>
    : <div className="ll-card-detail"><PlayingCard rank={detail} /><div>
      <span className="ll-eyebrow">{role(detail).en} / {role(detail).count} COPIES</span>
      <h2>{role(detail).verb}，是一种选择。</h2><p>{role(detail).effect}</p>
      <button type="button" onClick={() => setDetail(undefined)}>
        <ArrowLeft size={14} />返回角色列表</button></div></div>;
  return <Dialog title={detail == null ? '宫廷角色速查' : `${role(detail).name} · 角色详情`}
    wide onClose={onClose}>{content}</Dialog>;
}

function PlayerDialog({
  data,
  playerID,
  onClose,
}: {
  data: GameSnapshot;
  playerID: string;
  onClose: () => void;
}) {
  const value = data.playerData[playerID];
  return <Dialog title={`${playerLabel(playerID, data.roomData.players)} · 公开信息`}
    onClose={onClose}><div className="ll-player-dialog">
      <Portrait rank={data.roomData.players[playerID]?.seatIndex ?? 0} />
      <div><h2>{playerLabel(playerID, data.roomData.players)}</h2>
        <Hearts value={value?.favors} total={data.roomData.goal} />
        <p>{!value?.alive ? '本轮已经出局' : value.protected
          ? '侍女保护中，直到自己的下一回合开始' : '仍在本轮，手牌身份保密'}</p></div></div>
    <h3 className="ll-dialog-section-title">本轮公开弃牌</h3>
    <div className="ll-public-cards">{value?.discards.length
      ? value.discards.map(card => <span key={card.cardID}>
        <b>{card.rank}</b>{role(card.rank).name}</span>)
      : <p>还没有公开弃牌。</p>}</div>
    {value?.spyUsed && value.alive && <p className="ll-private-note">
      使用过密探；是否获得奖励将在轮末统一判定。</p>}
  </Dialog>;
}
