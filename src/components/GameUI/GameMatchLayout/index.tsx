import { Children, cloneElement, isValidElement, useState, type ReactElement, type ReactNode } from 'react';
import type { GameLayoutVariant } from '@/features/game-core/ui/types';
import { useGameViewport } from '../GameViewport';
import { ResponsiveDialog } from '../ResponsiveDialog';
import styles from './index.module.less';

type RegionProps = { className?: string; children?: ReactNode; 'data-game-layout-region'?: string;
  'data-game-region-label'?: string; 'data-game-region-priority'?: string };
export interface GameMatchLayoutProps {
  children: ReactElement<RegionProps>; variant: GameLayoutVariant;
  preserve?: boolean;
}
/** Domain children retain their exact DOM/classes; this component owns the region allocation. */
export function GameMatchLayout({ children, variant, preserve = false }: GameMatchLayoutProps) {
  const viewport = useGameViewport();
  const [panel, setPanel] = useState<ReactElement<RegionProps>>();
  const compact = viewport.height <= 640 && viewport.width < 768;
  const secondary = Children.toArray(children.props.children).filter((child): child is ReactElement<RegionProps> =>
    isValidElement<RegionProps>(child) && child.props['data-game-region-priority'] === 'secondary');
  const root = cloneElement(children, {
    className: `${children.props.className ?? ''} ${styles.layout}`,
    ...{ 'data-game-layout-root': variant, 'data-game-layout-preserve': preserve || undefined,
      'data-game-layout-compact': compact || undefined },
  });
  return <>{compact && secondary.length > 0 && <div className={styles.folded} data-game-layout-folded>
    {secondary.map((item, index) => <button key={index} type="button" onClick={() => setPanel(item)}>
      {item.props['data-game-region-label'] ?? '更多信息'}</button>)}
  </div>}{root}{panel && <ResponsiveDialog title={panel.props['data-game-region-label'] ?? '更多信息'}
    onClose={() => setPanel(undefined)}>{cloneElement(panel, { ...{ 'data-game-region-priority': undefined } })}</ResponsiveDialog>}</>;
}
