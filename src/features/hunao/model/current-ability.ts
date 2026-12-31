import type { HunaoRacer } from '@/api/generated/game-platform';
import { athlete } from './catalog';

export function currentAbility(racer: HunaoRacer) {
  return athlete(racer.copiedPower || racer.borrowed || racer.id) ?? athlete(racer.id);
}
