import type { HTMLAttributes, ReactNode } from 'react';
import styles from './index.module.less';
export interface GameScrollRegionProps extends HTMLAttributes<HTMLDivElement> {
  name: string; axis?: 'x' | 'y' | 'both'; children: ReactNode;
}
export function GameScrollRegion({ name, axis = 'y', children, className = '', tabIndex = 0, ...props }: GameScrollRegionProps) {
  return <div {...props} className={`${styles.region} ${styles[axis]} ${className}`} data-game-scroll-region={name}
    data-game-scroll-axis={axis} role={props.role ?? 'region'} aria-label={props['aria-label'] ?? name} tabIndex={tabIndex}>{children}</div>;
}
