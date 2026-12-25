import { useContext, type ReactNode } from 'react';
import { useGameUI } from '@/features/game-core/ui/context';
import { getGameUIConfig, gameThemeStyle } from '@/features/game-core/ui/registry';
import type { GameUIID } from '@/features/game-core/ui/types';
import { GameSurfaceViewportContext, useGameViewport, viewportStyle } from '../GameViewport';
import styles from './index.module.less';
export interface GameLoadingStateProps {
  gameType?: GameUIID; title?: string; description?: string; status?: string;
  fullScreen?: boolean; compact?: boolean; skeletons?: number; mark?: ReactNode;
}
export function GameLoadingState({ gameType, title = '正在进入牌桌', description = '正在同步房间与玩家状态', status, fullScreen = false, compact = false, skeletons = 0, mark }: GameLoadingStateProps) {
  const context = useGameUI(), surface = useContext(GameSurfaceViewportContext), viewport = useGameViewport();
  const config = gameType ? getGameUIConfig(gameType) : context;
  const standalone = fullScreen || !compact && !surface;
  return <section className={`${styles.loading} ${standalone ? styles.fullScreen : ''} ${compact ? styles.compact : ''}`}
    style={{ ...config ? gameThemeStyle(config) : {}, ...viewportStyle(viewport) }} role="status" aria-live="polite"
    aria-label={status || description || title} aria-busy="true" data-game-loading={config?.gameType}
    data-game-loading-placement={compact ? 'inline' : standalone ? 'screen' : 'page'}>
    <div className={styles.content} data-game-loading-content>
      <span className={styles.mark} aria-hidden="true">{mark ?? (config && <config.Mark size={56} />)}</span>
      <h2>{title}</h2>{(description || status) && <p>{description || status}</p>}
      <span className={styles.progress} aria-hidden="true"><i /></span>
      {skeletons > 0 && <div className={styles.skeletons} aria-hidden="true">{Array.from({ length: Math.min(skeletons, 6) }, (_, index) => <i key={index} />)}</div>}
    </div>
  </section>;
}
