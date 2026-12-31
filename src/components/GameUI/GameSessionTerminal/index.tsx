import { useId } from 'react';
import { ArrowLeft, CircleAlert, RefreshCw, type LucideIcon } from 'lucide-react';
import { ActionButton } from '../ActionButton';
import { GameCircleContent } from '../GameCircleContent';
import styles from './index.module.less';

export interface GameSessionTerminalProps {
 title: string;
 message: string;
 onLeave: () => void;
 onRetry?: () => void;
 retryLabel?: string;
 eyebrow?: string;
 icon?: LucideIcon;
}

/** One terminal scene, with game theme inherited from its application shell. */
export function GameSessionTerminal({ title, message, onLeave, onRetry, retryLabel = '重新验证', eyebrow = 'SESSION CLOSED', icon: Icon = CircleAlert }: GameSessionTerminalProps) {
  const titleID = useId();
  return <div className={styles.terminal} data-game-session-terminal data-game-scroll-region="session-status" aria-label="对局连接状态" tabIndex={0}>
    <section className={styles.content} data-game-session-terminal-content role="alert" aria-labelledby={titleID}>
      <GameCircleContent diameter={64} className={styles.icon} icon={<Icon size={28} aria-hidden="true" />} />
      <div className={styles.copy}>
        <span className={styles.eyebrow}>{eyebrow}</span>
        <h1 id={titleID}>{title}</h1>
        <p>{message}</p>
      </div>
      <div className={styles.actions} data-game-session-terminal-actions>
        {onRetry && <ActionButton className={`${styles.actionButton} ${styles.secondaryAction}`} onClick={onRetry}><RefreshCw size={16} />{retryLabel}</ActionButton>}
        <ActionButton className={`${styles.actionButton} ${styles.primaryAction}`} variant="primary" onClick={onLeave}><ArrowLeft size={16} />返回大厅</ActionButton>
      </div>
    </section>
  </div>;
}
