import type { ReactNode } from 'react';
import { useGameUI } from '@/features/game-core/ui/context';
import { getGameUIConfig, gameThemeStyle } from '@/features/game-core/ui/registry';
import type { GameUIID } from '@/features/game-core/ui/types';
import styles from './index.module.less';
import { GameCircleContent } from '../GameCircleContent';
export interface GameLoadingStateProps {
  gameType?: GameUIID;
  title?: string;
  description?: string;
  status?: string;
  fullScreen?: boolean;
  compact?: boolean;
  skeletons?: number;
  mark?: ReactNode;
}
export function GameLoadingState({ gameType, title = '正在进入牌桌', description = '正在同步房间与玩家状态', status, fullScreen = false, compact = false, skeletons = 0, mark }: GameLoadingStateProps) {
  const context = useGameUI(); const config = gameType ? getGameUIConfig(gameType) : context;
  return <section className={`${styles.loading} ${fullScreen ? styles.fullScreen : ''} ${compact ? styles.compact : ''}`}
    style={config ? gameThemeStyle(config) : undefined} role="status" aria-live="polite" aria-label={status ?? description} aria-busy="true" data-game-loading={config?.gameType}>
    <GameCircleContent className={styles.mark} diameter={64} icon={mark ?? (config && <config.Mark size={32} />)} />
    <h2>{title}</h2><p>{description}</p>{status && <small>{status}</small>}
    {skeletons > 0 && <div className={styles.skeletons} aria-hidden="true">{Array.from({ length: Math.min(skeletons, 6) }, (_, index) => <i key={index} />)}</div>}
  </section>;
}
