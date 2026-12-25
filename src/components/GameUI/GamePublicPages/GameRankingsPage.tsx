import type { ReactNode } from 'react';
import { CircleAlert, Trophy } from 'lucide-react';
import { GameTabs } from '../GameTabs';
import type { GameMobileRankingEntry } from '../GamePublicMobile/types';
import styles from '../GamePublicMobile/index.module.less';
import pageStyles from './index.module.less';

export interface GameRankingsPageProps<TMode extends string> {
  eyebrow: ReactNode;
  title: ReactNode;
  description: ReactNode;
  icon?: ReactNode;
  modes: readonly { value: TMode; label: ReactNode }[];
  mode: TMode;
  onModeChange: (mode: TMode) => void;
  entries: readonly GameMobileRankingEntry[];
  currentUserID?: string;
  renderAvatar: (entry: GameMobileRankingEntry) => ReactNode;
  controls?: ReactNode;
  state?: ReactNode;
  footer?: ReactNode;
  onEntrySelect?: (entry: GameMobileRankingEntry) => void;
}

export function GameRankingsPage<TMode extends string>({
  eyebrow,
  title,
  description,
  icon = <Trophy size={39} />,
  modes,
  mode,
  onModeChange,
  entries,
  currentUserID,
  renderAvatar,
  controls,
  state,
  footer,
  onEntrySelect,
}: GameRankingsPageProps<TMode>) {
  return <div className={`${pageStyles.page} ${pageStyles.rankings} ${styles.rankings}`}
    data-game-public-mobile="rankings" data-game-public-page="rankings"
    data-game-mobile-scroll-owner="rankings">
    <section className={styles.rankHero} data-game-mobile-rank-hero>
      <div><small>{eyebrow}</small><h1>{title}</h1>
        <p>{description}</p></div>
      <span className={styles.rankHeroIcon}
        data-game-mobile-rank-icon aria-hidden="true">{icon}</span>
    </section>
    <section className={styles.rankPanel} data-game-mobile-rank-panel>
      <header className={styles.rankStickyHeader}
        data-game-mobile-sticky-header="rankings">
        <div className={styles.rankControls}>
          <GameTabs items={modes} value={mode} onChange={onModeChange}
            ariaLabel="排行榜模式" className={styles.rankTabs}
            activeClassName={styles.activeTab} />
          {controls}
        </div>
        <div className={`${styles.rankRow} ${styles.rankHead}`}>
          <span>名次</span><span>玩家</span><span>场次</span><span>战绩</span>
        </div>
      </header>
      <div className={styles.rankList} data-game-mobile-rank-list>
        <div className={`${styles.rankState} ${
          !entries.length ? styles.rankStateStandalone : ''}`}
        data-game-mobile-rank-state>
          <span className={styles.rankErrorIcon}
            data-game-mobile-error-icon aria-hidden="true">
            <CircleAlert size={20} />
          </span>
          <span className={styles.rankErrorMessage}>排行榜暂时无法加载</span>
          <div className={styles.rankStateContent}>{state}</div>
        </div>
        {!entries.length && <div className={`${styles.mobileEmpty} ${
          styles.rankEmpty}`} data-game-mobile-empty="rankings">
          <span className={styles.mobileEmptyIcon}><Trophy size={20} /></span>
          <span className={styles.mobileEmptyCopy}><b>榜单等待第一局</b>
            <small>完成有效对局后，真实成绩会出现在这里。</small></span>
        </div>}
        {entries.map((entry, index) => {
          const mine = String(entry.id) === String(currentUserID);
          return <div className={`${styles.rankRow} ${mine ? styles.rankSelf : ''}`}
            key={entry.id}>
            <span className={styles.rankNumber}>
              {index === 0 ? <Trophy size={18} /> : index + 1}
            </span>
            {onEntrySelect ? <button type="button" className={`${styles.rankPlayer} ${pageStyles.playerAction}`}
              aria-label={`查看 ${entry.displayName} 的战绩`} onClick={() => onEntrySelect(entry)}>{renderAvatar(entry)}
              <b>{entry.displayName}</b>{mine && <em>你</em>}</button>
              : <span className={styles.rankPlayer}>{renderAvatar(entry)}
                <b>{entry.displayName}</b>{mine && <em>你</em>}</span>}
            <span>{entry.totalGames}</span>
            <strong aria-label={entry.metricLabel}>{entry.metric}</strong>
          </div>;
        })}
        {footer}
      </div>
    </section>
  </div>;
}
