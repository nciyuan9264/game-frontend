import { buildings, wonders } from './catalog';
import type { Board } from './types';
export interface FlexibleProduction { id: string; name: string; resources: number[] }
/** Display public production without counting one flexible source multiple times. */
export function cityResources(board: Board | undefined) {
 const flexible: FlexibleProduction[] = [];
 const discounts = new Set<number>();
 if (board) {
  for (const id of board.cards) {
   const card = buildings[id];
   if (card?.flex?.length) flexible.push({ id, name: card.name, resources: card.flex });
   card?.discount?.forEach(resource => discounts.add(resource));
  }
  for (const id of board.built) {
   const wonder = wonders[id];
   if (wonder?.flex?.length) flexible.push({ id, name: wonder.name, resources: wonder.flex });
  }
 }
 return { fixed: board?.production ?? [0, 0, 0, 0, 0], flexible, discounts: [...discounts].sort() };
}
