import { useState, type ReactNode } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ActionButton } from '../ActionButton';
import { useGameSurfaceViewport, viewportStyle } from '../GameViewport';
import { GameUIProvider } from '@/features/game-core/ui/context';
import { getGameUIConfig, gameThemeStyle } from '@/features/game-core/ui/registry';
import type { GameUIID } from '@/features/game-core/ui/types';
import styles from './index.module.less';

export function GameReplayHeading({ backTo, backLabel, kicker, title, className = '' }: {
  backTo: string; backLabel: string; kicker: ReactNode; title: ReactNode; className?: string;
}) {
  return <header className={`${styles.heading} ${className}`} data-game-replay-heading data-game-mobile-replay-heading>
    <Link to={backTo} aria-label={backLabel}><ArrowLeft size={19} /></Link>
    <div><small>{kicker}</small><strong title={typeof title === 'string' ? title : undefined}>{title}</strong></div>
    <span>只读回放</span>
  </header>;
}

export function GameReplayControls({ index, total, pending = false, onSelect, label = '回放进度', error, onRetry, loading, loaded, collapsed: controlledCollapsed, onToggleCollapse }: {
  index: number; total: number; pending?: boolean; onSelect: (index: number) => void; label?: string;
  error?: string; onRetry?: () => void; loading?: boolean; loaded?: number;
  collapsed?: boolean; onToggleCollapse?: () => void;
}) {
  const last = Math.max(0, total - 1);
  const [localCollapsed,setCollapsed] = useState(false);
  const collapsed = controlledCollapsed ?? localCollapsed;
  return <><div className={styles.toggle}><span>第 {index+1} / {Math.max(1,total)} 手</span>
    <button type="button" aria-expanded={!collapsed} aria-label={collapsed?'展开回放面板':'收起回放面板'} onClick={()=>onToggleCollapse ? onToggleCollapse() : setCollapsed(value=>!value)}>{collapsed?'展开':'收起'}</button></div>
   <div className={styles.controls} data-game-replay-controls data-collapsed={collapsed||undefined} aria-label="回放控制">
    <ActionButton disabled={pending || index <= 0} aria-label="初始局面" onClick={() => onSelect(0)}><ChevronsLeft size={18} /></ActionButton>
    <ActionButton disabled={pending || index <= 0} aria-label="上一手" onClick={() => onSelect(index - 1)}><ChevronLeft size={18} /></ActionButton>
    <label><span>{index + 1} / {Math.max(1,total)}</span>{!collapsed && <input type="range" min={0} max={last}
      aria-label={label} value={Math.min(index,last)} disabled={pending || last === 0}
      onChange={event => onSelect(Number(event.target.value))} />}</label>
    <ActionButton disabled={pending || index >= last} aria-label="下一手" onClick={() => onSelect(index + 1)}><ChevronRight size={18} /></ActionButton>
    <ActionButton disabled={pending || index >= last} aria-label="最终局面" onClick={() => onSelect(last)}><ChevronsRight size={18} /></ActionButton>
  </div>{error && <div role="alert" className={styles.progress}>回放加载暂停。
    <ActionButton onClick={onRetry}>继续加载</ActionButton></div>}
    {!error && loading && <div className={styles.progress} role="status">正在加载 {loaded ?? 0} / {total} 手</div>}</>;
}

export function GameReplayFrame({ gameType, heading, controls, children, variant = 'scroll' }: {
  gameType: GameUIID; heading: ReactNode; controls: ReactNode; children: ReactNode; variant?: 'scroll' | 'map';
}) {
  const viewport = useGameSurfaceViewport(), config = getGameUIConfig(gameType);
  return <GameUIProvider config={config}><main className={`${styles.frame} ${gameType === 'warchest' ? 'warchest-root' : ''}`}
    style={{...gameThemeStyle(config),...viewportStyle(viewport)}} data-game-replay-viewport data-game-replay-layout={variant}>
    {heading}<div className={styles.body} data-game-scroll-region="replay-content" aria-label="回放内容" tabIndex={0}>{children}</div>
    <footer className={styles.dock}>{controls}</footer>
  </main></GameUIProvider>;
}
