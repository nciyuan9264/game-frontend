import { useGameUI } from '@/features/game-core/ui/context';
import { useEffect, useRef, type ReactNode } from 'react';
import { History, LogOut, Mail, Pencil } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ActionButton } from '../ActionButton';
import { useMobileViewport } from '@/features/game-core/hooks/useMobileViewport';
import { GameResourceState } from '../GameResourceState';
import type {
  GameMobileHistoryItem,
  GameMobileProfileStat,
} from '../GamePublicMobile/types';
import styles from '../GamePublicMobile/index.module.less';
import pageStyles from './index.module.less';

export interface GameProfilePageProps {
  avatar: ReactNode;
  eyebrow?: ReactNode;
  name: ReactNode;
  /** Compatibility input; nonessential IDs are shown on the account profile. */
  playerID: ReactNode;
  email?: ReactNode;
  stats: readonly GameMobileProfileStat[];
  historyTitle?: ReactNode;
  historyItems: readonly GameMobileHistoryItem[];
  emptyHistory?: ReactNode;
  historyHasMore?: boolean;
  historyLoading?: boolean;
  onHistoryLoadMore?: () => void;
  historyError?: ReactNode;
  onHistoryRetry?: () => void;
  logoutVisibility?: 'desktop-and-admin' | 'admin-only';
  isAdmin?: boolean;
  logoutPending?: boolean;
  logoutError?: ReactNode;
  onLogout: () => void;
}

export function GameProfilePage({
  avatar,
  eyebrow,
  name,
  email,
  stats,
  historyTitle,
  historyItems,
  emptyHistory,
  historyHasMore = false,
  historyLoading = false,
  onHistoryLoadMore,
  historyError, onHistoryRetry, logoutVisibility = 'desktop-and-admin',
  isAdmin = false,
  logoutPending,
  logoutError,
  onLogout,
}: GameProfilePageProps) {
  const config = useGameUI();
  eyebrow ??= config?.presentation?.profile.eyebrow;
  historyTitle ??= config?.presentation?.profile.historyTitle ?? '对局记录';
  const { isMobile } = useMobileViewport();
  const rootRef = useRef<HTMLDivElement>(null);
  const historyEndRef = useRef<HTMLDivElement>(null);
  const requestedRef = useRef(false);
  useEffect(() => {
    if (historyLoading) {
      requestedRef.current = false;
      return;
    }
    const root = rootRef.current;
    const target = historyEndRef.current;
    if (!root || !target || !historyHasMore || !onHistoryLoadMore || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || requestedRef.current) return;
      requestedRef.current = true;
      onHistoryLoadMore();
    }, {
      root,
      rootMargin: '180px 0px',
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [
    historyHasMore,
    historyItems.length,
    historyLoading,
    onHistoryLoadMore,
  ]);

  return <div className={`${pageStyles.page} ${pageStyles.profile} ${styles.profile}`}
    ref={rootRef}
    data-game-public-mobile="profile" data-game-public-page="profile"
    data-game-mobile-scroll-owner="profile">
    <section className={styles.profileCard}>
      <div className={styles.profileIdentity}><div>
          <small className={styles.profileEyebrow}>{eyebrow}</small>
          <h1>{name}</h1>
          <span className={`${styles.profileIdentityEmail} ${pageStyles.profileEmail}`}
            data-game-profile-email><Mail size={15} aria-hidden="true" /><span>{email || '邮箱未绑定'}</span></span>
        </div><a className={styles.profileAvatarLink}
          href="https://auth.gamebus.online/profile" aria-label="编辑资料">
          {avatar}<span className={styles.profileAvatarEdit}>
            <Pencil size={13} /></span>
        </a></div>
      <div className={styles.profileStats}>{stats.map((stat, index) =>
        <span key={index}><b>{stat.value}</b><small>{stat.label}</small></span>)}
      </div>
    </section>
    <section className={styles.profileHistory}>
      <header className={styles.profileHistoryHeader}
        data-game-mobile-sticky-header="profile">
        <h2>{historyTitle}</h2>
      </header>
      {historyError && <GameResourceState kind="error" title="对局记录暂时无法加载"
        description="稍后重试，已显示的记录会保留。" onAction={onHistoryRetry} actionLabel="重新加载记录" />}
      {historyLoading && !historyItems.length ? <GameResourceState kind="loading" title="正在整理对局记录" /> : historyItems.length
        ? <div className={styles.historyList} data-game-history-list>{historyItems.map(item => {
          const content = <><span><b>{item.title}</b><small>{item.detail}</small>
          </span>{item.accessory != null && <span
            className={styles.historyAccessory}>{item.accessory}</span>}</>;
          if (item.href) return <Link key={item.id} to={item.href}>{content}</Link>;
          return <button key={item.id} type="button" onClick={item.onClick}
            disabled={!item.onClick}>{content}</button>;
        })}</div>
        : !historyError && <div className={styles.mobileEmpty}
          data-game-mobile-empty="profile">
          <span className={styles.mobileEmptyIcon}><History size={20} /></span>
          <div className={`${styles.mobileEmptyCopy} ${styles.profileEmptyCopy}`}>
            {emptyHistory || <><b>还没有对局记录</b>
              <small>完成一局后，这里会留下你的对局记录。</small></>}
          </div>
        </div>}
      {historyHasMore && <div ref={historyEndRef}
        className={styles.historySentinel} aria-hidden="true" />}
      {(isAdmin || logoutVisibility === 'desktop-and-admin' && !isMobile) && <div className={styles.profileAdminLogout}>
        <ActionButton variant="quiet" pending={logoutPending} onClick={onLogout}>
          <LogOut size={14} />退出登录
        </ActionButton>
        {logoutError && <p role="alert" className={styles.profileError}>
          {logoutError}</p>}
      </div>}
    </section>
  </div>;
}
