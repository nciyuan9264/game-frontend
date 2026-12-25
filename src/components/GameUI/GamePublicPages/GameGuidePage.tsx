import { useGameUI } from '@/features/game-core/ui/context';
import type { ReactNode } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { GameGuideHint, GameGuideActions } from '../GameGuideControls';
import { ActionButton } from '../ActionButton';
import { GameTabs } from '../GameTabs';
import type { GamePublicFact } from '../GamePublicMobile/types';
import styles from '../GamePublicMobile/index.module.less';
import pageStyles from './index.module.less';

export interface GameGuidePageProps {
  visual: ReactNode;
  visualFill?: boolean;
  facts: readonly GamePublicFact[];
  tabs: readonly { value: number; label: ReactNode }[];
  index: number;
  onSelect: (index: number) => void;
  eyebrow?: ReactNode;
  title: ReactNode;
  description: ReactNode;
  points?: readonly ReactNode[];
  detail?: ReactNode;
  hint: ReactNode;
  primaryLabel: ReactNode;
  onPrimary: () => void;
  secondaryAction?: ReactNode;
}

export function GameGuidePage({
  visual,
  visualFill,
  facts,
  tabs,
  index,
  onSelect,
  eyebrow,
  title,
  description,
  points,
  detail,
  hint,
  primaryLabel,
  onPrimary,
  secondaryAction,
}: GameGuidePageProps) {
  const config = useGameUI();
  eyebrow ??= config?.presentation?.guide.eyebrow;
  return <div className={`${pageStyles.page} ${pageStyles.guide} ${styles.guide}`}
    data-game-public-mobile="guide" data-game-public-page="guide" data-game-mobile-no-scroll>
    <aside className={styles.guideVisual} data-game-mobile-guide-visual>
      <div className={`${styles.guideMedia} ${
        visualFill ? styles.guideMediaFill : ''}`}
      data-game-mobile-guide-media>{visual}</div><div className={styles.guideFacts} data-game-guide-facts>
        {facts.map((fact, factIndex) => <span key={factIndex}>{fact.icon}
          <b>{fact.value}</b><small>{fact.label}</small></span>)}
      </div>
    </aside>
    <section className={styles.guidePanel} data-game-mobile-guide-panel>
      <div className={styles.guideBody}
        data-game-mobile-scroll-owner="guide">
        <GameTabs items={tabs} value={index} onChange={onSelect}
          ariaLabel="玩法章节" className={styles.guideTabs}
          activeClassName={styles.activeTab} />
        <small>{eyebrow}</small><h1>{title}</h1><p>{description}</p>
        {points?.length && <ol>{points.map((point, pointIndex) =>
          <li key={pointIndex}>{point}</li>)}</ol>}
        {detail}
      </div>
      <GameGuideHint>{hint}</GameGuideHint>
      <GameGuideActions>
        <ActionButton disabled={index === 0} onClick={() => onSelect(Math.max(0, index - 1))}>
          <ArrowLeft size={16} />上一步
        </ActionButton>
        <ActionButton variant="primary" onClick={onPrimary}>
          {primaryLabel}<ArrowRight size={16} />
        </ActionButton>
        {secondaryAction}
      </GameGuideActions>
    </section>
  </div>;
}
