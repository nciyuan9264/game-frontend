import type { GameSound } from '@/components/GameUI/GameAudio';
import type { ClimbEvent } from './events';

export const CANTSTOP_SOUNDS = [
  'cantstop-roll-a', 'cantstop-roll-b', 'cantstop-land', 'cantstop-select',
  'cantstop-advance', 'cantstop-bank', 'cantstop-summit', 'cantstop-bust', 'cantstop-victory',
] as const satisfies readonly GameSound[];
export const ROLL_SOUNDS = ['cantstop-roll-a', 'cantstop-roll-b', 'cantstop-land'] as const;
export const CLIMB_SOUNDS = ['cantstop-advance', 'cantstop-bank', 'cantstop-summit', 'cantstop-bust', 'cantstop-victory'] as const;

export function soundForClimb(event: ClimbEvent): GameSound {
  if (event.kind === 'bust') return 'cantstop-bust';
  if (event.kind === 'advance') return 'cantstop-advance';
  return event.claims.length ? 'cantstop-summit' : 'cantstop-bank';
}
