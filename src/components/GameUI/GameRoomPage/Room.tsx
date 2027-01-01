import type { ReactNode } from 'react';
import { ArrowRight, Bot, Check, Globe, Lock, Plus, ShieldCheck, Users } from 'lucide-react';
import { ActionButton } from '../ActionButton';
import { GameRoomSeatGrid } from './SeatGrid';
import type {
  GameMobileRoomFact,
  GameMobileRoomPlayer,
  GameMobileRoomSummary,
} from '../GameRoomMobile/types';
import styles from '../GameRoomMobile/index.module.less';
import pageStyles from './index.module.less';
import { GameMatchTopbar } from '../GameMatchTopbar';

export interface GameRoomPageProps {
  /** Approved domain stage, e.g. Acquire's original orbit seats. */
  stage?: ReactNode;
  variant?: 'standard' | 'acquire-classic';
  roomID: string;
  title?: ReactNode;
  kicker: ReactNode;
  /** Compatibility input. Preparation is expressed by seats and the action dock. */
  statusLabel?: ReactNode;
  visibility: 'public' | 'private';
  gameLabel: ReactNode;
  players: readonly GameMobileRoomPlayer[];
  seats: readonly (GameMobileRoomPlayer | undefined)[];
  facts: readonly GameMobileRoomFact[];
  summary: readonly GameMobileRoomSummary[];
  summaryTitle: ReactNode;
  summaryEyebrow?: ReactNode;
  authorityHint: ReactNode;
  readinessTitle: ReactNode;
  readinessDescription: ReactNode;
  ownerActionLabel?: ReactNode;
  memberReadyLabel?: ReactNode;
  memberCancelReadyLabel?: ReactNode;
  owner: boolean;
  enabled: boolean;
  pending?: boolean;
  canStart: boolean;
  denseSeats?: boolean;
  media?: ReactNode;
  mediaPlacement?: 'backdrop' | 'lead';
  extension?: ReactNode;
  renderAvatar: (player: GameMobileRoomPlayer, size: number) => ReactNode;
  renderSeatDecoration?: (player: GameMobileRoomPlayer, index: number) => ReactNode;
  onLeave: () => void;
  onSettings: () => void;
  onInvite: () => void;
  onAddAI: (seatIndex?: number) => void;
  onRemove: (playerID: string) => void;
  onReady: () => void;
  onStart: () => void;
  classNames?: {
    table?: string;
    summary?: string;
    dock?: string;
    seatGrid?: string;
    seat?: string;
  };
}

export function GameRoomPage({
  stage, variant = 'standard',
  roomID,
  title = roomID,
  kicker,
  visibility,
  gameLabel,
  players,
  seats,
  facts,
  summary,
  summaryTitle,
  summaryEyebrow = 'BEFORE THE FIRST MOVE',
  authorityHint,
  readinessTitle,
  readinessDescription,
  ownerActionLabel = '开始对局',
  memberReadyLabel = '我准备好了',
  memberCancelReadyLabel = '取消准备',
  owner,
  enabled,
  pending,
  canStart,
  denseSeats,
  media,
  mediaPlacement = 'backdrop',
  extension,
  renderAvatar,
  renderSeatDecoration,
  onLeave,
  onSettings,
  onInvite,
  onAddAI,
  onRemove,
  onReady,
  onStart,
  classNames,
}: GameRoomPageProps) {
  const readyCount = players.filter(player => player.ready && (player.online || player.ai)).length;
  const aiCount = players.filter(player => player.ai).length;
  const selfReady = players.find(player => player.self)?.ready;

  return <div className={`${pageStyles.room} ${styles.mobileOnly}`} data-game-room-mobile data-game-room-page data-game-room-variant={variant} data-game-room-media-placement={mediaPlacement}>
    <GameMatchTopbar scene="room" onBack={onLeave} backLabel="离开当前房间" title={title} kicker={kicker}
      actions={[
        ...(owner ? [{ id: 'settings' as const, label: '房间设置', onAction: onSettings }] : []),
        { id: 'invite', label: '邀请好友', onAction: onInvite },
      ]} />
    <div className={styles.roomContent}
      data-game-mobile-scroll-owner="room-content" data-game-room-content>
      <section className={`${styles.tablePanel} ${classNames?.table ?? ''}`}
        data-game-mobile-room-table>
        <header><span><Users size={15} />{gameLabel}<i />
          {players.length} / {seats.length} 人</span>
          <div className={styles.preparation} data-game-room-preparation><span className={styles.done}>
            <Check size={11} />入座</span><i /><span className={styles.active}>
              02 准备</span><i /><span>03 开局</span></div>
        </header>
        {stage ?? <div className={styles.tableStage} data-game-mobile-room-stage>
          {media && <div className={styles.tableMedia}
            data-game-mobile-room-media>{media}</div>}
          <GameRoomSeatGrid seats={seats} owner={owner} enabled={enabled}
            dense={denseSeats} renderAvatar={renderAvatar}
            renderDecoration={renderSeatDecoration}
            className={classNames?.seatGrid}
            seatClassName={classNames?.seat}
            onAddAI={seatIndex => onAddAI(seatIndex)} onInvite={onInvite}
            onRemove={onRemove} />
          {extension}
        </div>}
        <footer>{facts.map((fact, index) => <span key={index}>{fact.icon}
          <small>{fact.label}</small><b>{fact.value}</b></span>)}</footer>
      </section>
      <aside className={`${styles.summary} ${classNames?.summary ?? ''}`}
        data-game-mobile-room-summary>
        <small>{summaryEyebrow}</small><h2>{summaryTitle}</h2>
        <div className={styles.visibility}>
          {visibility === 'private' ? <Lock size={22} /> : <Globe size={22} />}
          <span><b>{visibility === 'private' ? '私密房间' : '公开房间'}</b>
            <p>{visibility === 'private'
              ? '凭完整房间号或邀请链接加入'
              : '其他玩家可以从大厅找到这张桌'}</p></span>
        </div>
        <dl>{summary.map((item, index) => <div key={index}>
          <dt>{item.label}</dt><dd>{item.value}</dd></div>)}
          <div><dt>人机玩家</dt><dd>{aiCount} 位</dd></div>
          <div><dt>已准备</dt><dd>{readyCount} / {players.length} 人</dd></div>
        </dl>
        {owner && <ActionButton disabled={!enabled || players.length >= seats.length}
          onClick={() => onAddAI()}><Bot size={15} />
          {players.length >= seats.length ? '席位已满' : '添加人机'}
          <Plus size={13} /></ActionButton>}
        <div className={styles.authorityHint}><ShieldCheck size={17} />
          <span>{authorityHint}</span></div>
      </aside>
    </div>
    <footer className={`${styles.startBar} ${classNames?.dock ?? ''}`}
      data-game-mobile-room-dock data-game-room-actions>
      <div><span className={`${styles.readinessIcon} ${canStart ? styles.readyIcon : ''}`}>
        {canStart ? <Check size={17} /> : <Users size={17} />}</span>
        <span><strong>{readinessTitle}</strong>
          <small>{readinessDescription}</small></span></div>
      <ActionButton variant="primary" pending={pending}
        disabled={!enabled || owner && !canStart}
        onClick={owner ? onStart : onReady}>
        {owner
          ? ownerActionLabel
          : selfReady ? memberCancelReadyLabel : memberReadyLabel}
        <ArrowRight size={16} />
      </ActionButton>
    </footer>
  </div>;
}
