import type { ReactNode } from 'react';
import styles from './index.module.less';

export function GameReplayLayout({ children, controls, className = '' }: {
  children: ReactNode;
  controls?: ReactNode;
  className?: string;
}) {
  return <div className={`${className} ${styles.root}`} data-game-replay>
    <div className={styles.content} data-game-replay-content>{children}</div>
    {controls && <footer className={styles.navigation} data-game-replay-navigation>{controls}</footer>}
  </div>;
}
