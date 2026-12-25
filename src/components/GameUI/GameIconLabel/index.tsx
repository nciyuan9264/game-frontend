import type { ReactNode } from 'react';
import styles from './index.module.less';

export function GameIconLabel({ icon, children, className = '' }: {
  icon: ReactNode; children: ReactNode; className?: string;
}) {
  return <span className={`${styles.label} ${className}`} data-game-icon-label>
    {icon}<span>{children}</span>
  </span>;
}
