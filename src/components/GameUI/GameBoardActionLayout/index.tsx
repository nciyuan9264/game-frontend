import type { CSSProperties, ReactNode } from 'react';
import { GameScrollRegion } from '../GameScrollRegion';
import styles from './index.module.less';

export interface GameBoardActionLayoutProps {
  board: ReactNode;
  actions: ReactNode;
  className?: string;
  label: string;
  /** A sidebar on desktop; the same budgeted stack on mobile. */
  variant?: 'stacked' | 'sidebar';
  /** A game-level height budget, never derived from the current action/phase. */
  actionBudget?: { normal: number; compact: number };
}
/** Keep the board's geometry independent of the amount of action content. */
export function GameBoardActionLayout({ board, actions, className = '', label, variant = 'stacked', actionBudget = { normal: 248, compact: 228 } }: GameBoardActionLayoutProps) {
  const style = { '--game-board-action-normal': `${actionBudget.normal}px`, '--game-board-action-compact': `${actionBudget.compact}px` } as CSSProperties;
  return <section className={`${styles.layout} ${className}`} style={style} aria-label={label}
    data-game-board-action-layout data-game-board-action-variant={variant} data-game-layout-region="board" data-game-region-priority="essential" data-game-region-label={label}>
    <div className={styles.board} data-game-board-area>{board}</div>
    <div className={styles.actions} data-game-board-actions>{actions}</div>
  </section>;
}

export interface GameActionPanelProps {
  children: ReactNode;
  primary: ReactNode;
  name: string;
  label: string;
  className?: string;
}
/** Long details scroll above a stable, always-visible primary action row. */
export function GameActionPanel({ children, primary, name, label, className = '' }: GameActionPanelProps) {
  return <section className={`${styles.panel} ${className}`} aria-label={label} data-game-action-panel>
    <GameScrollRegion name={name} aria-label={`${label}详情`} className={styles.body} data-game-action-body>{children}</GameScrollRegion>
    <div className={styles.primary} data-game-primary-action>{primary}</div>
  </section>;
}
