import type { ReactNode } from 'react';
import { ArrowRight, Building2, Lock, Users } from 'lucide-react';
import { ActionButton } from '../ActionButton';
import styles from './index.module.less';

export interface GameRoomProgress {
  current: number;
  total: number;
  label: string;
  description?: ReactNode;
}

export interface GameRoomCardProps {
  roomID: string;
  ownerName: ReactNode;
  ownerAvatar: ReactNode;
  playerCount: number;
  maxPlayers: number;
  status: ReactNode;
  progress?: GameRoomProgress;
  privateRoom?: boolean;
  actionLabel: ReactNode;
  actionDisabled?: boolean;
  onEnter: () => void;
  actionAriaLabel?: string;
}

export function GameRoomCard({
  roomID,
  ownerName,
  ownerAvatar,
  playerCount,
  maxPlayers,
  status,
  progress,
  privateRoom,
  actionLabel,
  actionDisabled,
  onEnter, actionAriaLabel,
}: GameRoomCardProps) {
  const progressTotal = progress?.total ?? 0;
  const rawProgressCurrent = progress?.current ?? 0;
  const hasProgress = !!progress
    && Number.isFinite(rawProgressCurrent)
    && Number.isFinite(progressTotal)
    && progressTotal > 0;
  const progressCurrent = hasProgress
    ? Math.min(progressTotal, Math.max(0, rawProgressCurrent))
    : 0;

  return <article className={styles.card} data-game-mobile-room-card data-game-room-card aria-label={`房间 ${roomID}`}>
    <div className={styles.heading} data-game-room-card-heading>
      <div className={styles.identity}><small>房间号</small>
        <h3 title={roomID}>{roomID}</h3></div>
      <span data-game-room-card-status className={`${styles.status} ${typeof status === 'string' && /对局|结束/.test(status) ? styles.playing : ''}`}>{status}</span>
    </div>
    <div className={styles.meta}>
      <div className={styles.host}>{ownerAvatar}
        <strong title={typeof ownerName === 'string' ? ownerName : undefined}>{ownerName}</strong></div>
      <span className={styles.mode}>{privateRoom
        ? <><Lock size={12} />仅你可见</>
        : <><Building2 size={13} />经典对局</>}</span>
    </div>
    {hasProgress && <div className={styles.progress} role="progressbar"
      aria-label={progress.label} aria-valuemin={0}
      aria-valuemax={progressTotal} aria-valuenow={progressCurrent}>
      <i style={{ width: `${progressCurrent / progressTotal * 100}%` }} />
    </div>}
    <div className={styles.bottom}><div className={styles.capacity}>
      <span><Users size={16} /><b>{playerCount}</b> / {maxPlayers} 人</span>
      {hasProgress && progress.description
        && <small>{progress.description}</small>}
    </div>
      <ActionButton aria-label={actionAriaLabel} disabled={actionDisabled} onClick={onEnter}>
        {actionLabel}<ArrowRight size={15} />
      </ActionButton></div>
  </article>;
}
