import type { ReactNode } from 'react';
import { CircleAlert, WifiOff } from 'lucide-react';
import { useGameUI } from '@/features/game-core/ui/context';
import { getGameUIConfig, gameThemeStyle } from '@/features/game-core/ui/registry';
import type { GameUIID } from '@/features/game-core/ui/types';
import { ActionButton } from '../ActionButton';
import { GameLoadingState } from '../GameLoadingState';
import styles from './index.module.less';
export interface GameResourceStateProps {
  kind: 'loading' | 'empty' | 'error' | 'disconnected'; gameType?: GameUIID;
  title: string; description?: string; actionLabel?: string; onAction?: () => void; detail?: ReactNode;
}
export function GameResourceState({ kind, gameType, title, description, actionLabel, onAction, detail }: GameResourceStateProps) {
  const context = useGameUI(); const config = gameType ? getGameUIConfig(gameType) : context;
  if (kind === 'loading') return <GameLoadingState compact gameType={gameType} title={title} description={description ?? ''} />;
  const Icon = kind === 'error' ? CircleAlert : kind === 'disconnected' ? WifiOff : config?.Mark;
  return <div className={styles.state} style={config ? gameThemeStyle(config) : undefined} role={kind === 'error' ? 'alert' : 'status'} data-game-resource-state={kind}>
    <span className={styles.icon} aria-hidden="true">{Icon && <Icon size={24} />}</span><h3>{title}</h3>{description && <p>{description}</p>}
    {detail}{onAction && actionLabel && <ActionButton onClick={onAction}>{actionLabel}</ActionButton>}
  </div>;
}
