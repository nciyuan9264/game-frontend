import { useEffect, type ReactNode } from 'react';
import type { GameLayoutVariant } from '@/features/game-core/ui/types';
import { useGameUI } from '@/features/game-core/ui/context';
import styles from './index.module.less';
import spacing from './spacing.module.less';
import { useGameSurfaceViewport, viewportStyle } from '../GameViewport';
export interface GameMatchViewportProps {
  children: ReactNode; topbar?: ReactNode; status?: ReactNode; actions?: ReactNode;
  variant?: GameLayoutVariant; className?: string;
}
export function GameMatchViewport(props: GameMatchViewportProps) {
  const { children, topbar, status, actions, variant, className = '' } = props;
  const config = useGameUI();
  const viewport = useGameSurfaceViewport();
  useEffect(() => {
    const previous = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, []);
  return <main style={viewportStyle(viewport)} className={`${styles.viewport} ${spacing.frame} ${className}`} data-game-match-viewport data-game-height-tier={viewport.height <= 640 ? 'compact' : viewport.height <= 760 ? 'regular' : 'tall'} data-game-match-layout={variant ?? config?.play.layout ?? 'board-with-sidebar'}>
    {topbar && <div className={styles.fixed} data-game-match-topbar-row>{topbar}</div>}{status && <div className={styles.fixed}>{status}</div>}
    <div className={styles.stage} data-game-match-stage>{children}</div>{actions && <div className={styles.fixed} data-game-match-actions>{actions}</div>}
  </main>;
}
