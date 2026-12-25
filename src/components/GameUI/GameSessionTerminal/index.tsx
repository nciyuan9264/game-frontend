import type { ReactNode } from 'react';
import styles from './index.module.less';

/** A terminal connection state owns the whole scene; game-specific copy and marks stay intact. */
export function GameSessionTerminal({ children }: { children: ReactNode }) {
  return <div className={styles.terminal} data-game-session-terminal data-game-scroll-region="session-status" aria-label="对局连接状态" tabIndex={0}>
    <div className={styles.content}>{children}</div>
  </div>;
}
