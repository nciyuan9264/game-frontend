import type { CSSProperties } from 'react';
import type { YahtzeePlayerState, YahtzeeScoreOption } from '@/api/generated/game-platform';
import { useGameElementSize, useGameSurfaceViewport } from '@/components/GameUI/GameViewport';
import { Scorecard } from '../Scorecard';

/** The scroll owner mounts with the board, including when opening the final score review. */
export function ScoreOptions({ player, options, selected, section, disabled, showUnavailable, onSelect }: {
  player: YahtzeePlayerState;
  options: YahtzeeScoreOption[];
  selected: string;
  section: 'upper' | 'lower';
  disabled: boolean;
  showUnavailable: boolean;
  onSelect: (category: string) => void;
}) {
  const area = useGameElementSize<HTMLDivElement>();
  const viewport = useGameSurfaceViewport();
  const rows = viewport.width < 768 ? section === 'upper' ? 3 : 4 : 7;
  const height = area.size ? Math.max(48, Math.min(76, Math.floor((area.size.height - (rows - 1) * 8 - 2) / rows))) : 48;
  const shared = { layout: 'cards' as const, player, options, selected, onSelect, disabled, showUnavailable };
  return <div className="yz-score-scroll" ref={area.ref} style={{ '--yz-score-card-height': `${height}px` } as CSSProperties}
    data-game-score-options data-game-scroll-region="yahtzee-score-options" tabIndex={0} aria-label="计分选项">
    <div className="yz-score-mobile yz-score-section-fade" key={section}><Scorecard {...shared} section={section} /></div>
    <div className="yz-score-desktop"><Scorecard {...shared} /></div>
  </div>;
}
