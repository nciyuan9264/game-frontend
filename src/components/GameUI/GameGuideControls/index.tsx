import type { ReactNode } from 'react';
import { ShieldCheck } from 'lucide-react';
import styles from './index.module.less';

export function GameGuideHint({ children }: { children: ReactNode }) {
  if (children == null || children === false) return null;
  return <div className={styles.hint} data-game-guide-hint data-game-icon-align="start"><ShieldCheck size={16} /><span>{children}</span></div>;
}

export function GameGuideActions({ children }: { children: ReactNode }) {
  return <div className={styles.actions} data-game-guide-actions>{children}</div>;
}
