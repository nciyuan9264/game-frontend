import styles from './index.module.less';

export interface ResultScoreItem {
  id: string;
  label: string;
  value: number;
  prefix?: '+' | '−';
  unit?: string;
  detail?: string;
}

export interface GameResultBreakdownProps {
  title?: string;
  items: ResultScoreItem[];
  total: number;
}

export function GameResultBreakdown({
  title = '你的分数从哪里来',
  items,
  total,
}: GameResultBreakdownProps) {
  return <section className={styles.breakdown} data-game-result-breakdown>
    <h2 className={styles.title}>{title}</h2>
    <dl className={styles.rows}>
      {items.map(item => <div className={styles.row} key={item.id}
        data-game-result-score-row data-zero={item.value === 0}>
        <dt><span>{item.label}</span>{item.detail && <small>{item.detail}</small>}</dt>
        <dd><strong data-game-result-score-value>{item.prefix}{item.value}</strong>
          <small>{item.unit ?? '分'}</small></dd>
      </div>)}
    </dl>
    <div className={styles.total} data-game-result-score-total>
      <span>总分</span><strong><span data-game-result-score-value>{total}</span><small>分</small></strong>
    </div>
  </section>;
}
