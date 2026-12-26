import type { ReactNode } from 'react';
import styles from './index.module.less';

export interface GameRulesSummaryItem {
  id: string;
  title: string;
  content: ReactNode;
}

export function GameRulesSummary({ items, note }: {
  items: readonly GameRulesSummaryItem[];
  note?: ReactNode;
}) {
  return <div className={styles.summary} data-game-rules-summary>
    <ol role="list">{items.map((item, index) => <li key={item.id}>
      <span className={styles.number} aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
      <div><h3>{item.title}</h3><p>{item.content}</p></div>
    </li>)}</ol>
    {note && <aside className={styles.note}>{note}</aside>}
  </div>;
}
