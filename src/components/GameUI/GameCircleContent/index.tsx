import type { ReactNode } from 'react';
import styles from './index.module.less';

/** Only one short value OR an icon belongs inside the circle; labels stay outside. */
export function GameCircleContent({ icon, value, label, diameter = 64, className = '' }: {
 icon?: ReactNode; value?: string | number; label?: ReactNode; diameter?: number; className?: string;
}) {
 const short = value != null && String(value).length <= 2;
 return <span className={styles.group} data-game-circle-content>
  <span className={`${styles.circle} ${className}`} style={{width:diameter,height:diameter,padding:Math.ceil(diameter*.18)}}
   data-game-circle-safe-area>{icon ?? (short ? value : undefined)}</span>
  {value != null && !short && <strong>{value}</strong>}{label && <span>{label}</span>}
 </span>;
}
