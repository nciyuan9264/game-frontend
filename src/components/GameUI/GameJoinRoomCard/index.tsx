import type { ChangeEventHandler, FormEventHandler, ReactNode } from 'react';
import { ArrowRight, KeyRound } from 'lucide-react';
import styles from './index.module.less';
export interface GameJoinRoomCardProps {
  code: string;
  onCodeChange?: (code: string) => void;
  onChange?: ChangeEventHandler<HTMLInputElement>;
  onLookup?: () => void;
  onSubmit?: FormEventHandler<HTMLFormElement>;
  title?: ReactNode;
  detail?: ReactNode;
  pending?: boolean;
  error?: ReactNode;
  className?: string;
}
export function GameJoinRoomCard({ code, onCodeChange, onChange, onLookup, onSubmit, title = '朋友已经开好房间？', detail, pending = false, error, className = '' }: GameJoinRoomCardProps) {
  return <section className={`${styles.card} ${className}`} data-game-join-room-card data-game-lobby-join data-game-mobile-lobby-join>
    <h3><KeyRound size={18} />{title}</h3>{detail && <p>{detail}</p>}
    <form onSubmit={event => { event.preventDefault(); if (!code.trim() || pending) return; if (onSubmit) onSubmit(event); else onLookup?.(); }}>
      <input aria-label="查找房间号" placeholder="输入完整房间号" value={code} disabled={pending}
        onChange={onChange ?? (event => onCodeChange?.(event.target.value))} autoCapitalize="off" autoCorrect="off" spellCheck={false} />
      <button type="submit" disabled={!code.trim() || pending} aria-label={pending ? '正在查找房间' : '查找房间'}><ArrowRight size={19} /></button>
    </form>{error && <div role="alert" className={styles.error}>{error}</div>}
  </section>;
}
