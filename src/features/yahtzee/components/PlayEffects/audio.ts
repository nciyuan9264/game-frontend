import type { GameSound } from '@/components/GameUI/GameAudio';
import type { ScoreEvent } from './events';

export const YAHTZEE_SOUNDS = [
  'yahtzee-roll-a', 'yahtzee-roll-b', 'yahtzee-land', 'yahtzee-hold',
  'yahtzee-pattern', 'yahtzee-pattern-strong', 'yahtzee-five-kind', 'yahtzee-victory',
] as const satisfies readonly GameSound[];
export const ROLL_SOUNDS = ['yahtzee-roll-a', 'yahtzee-roll-b', 'yahtzee-land'] as const;
export const SCORE_SOUNDS = ['yahtzee-pattern', 'yahtzee-pattern-strong', 'yahtzee-five-kind', 'yahtzee-victory'] as const;

export function soundForScore(event: ScoreEvent): GameSound | undefined {
  if (event.tier === 'zero') return undefined;
  if (event.tier === 'yahtzee') return 'yahtzee-five-kind';
  if (['three-kind', 'full-house', 'small-straight'].includes(event.category)) return 'yahtzee-pattern';
  if (['four-kind', 'large-straight'].includes(event.category)) return 'yahtzee-pattern-strong';
  return event.tier === 'great' ? 'yahtzee-pattern-strong' : 'yahtzee-pattern';
}
