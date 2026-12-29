import type { SixNimmtPlacement, SixNimmtRow, SixNimmtTurnResolution } from '@/api/generated/game-platform';
import type { GameSnapshot } from '../../model/session';
import { bullheads } from '../../model/cards';

export type PlayStyle = 'b' | 'c';
export interface PlacementScene { key: string; placement: SixNimmtPlacement; before: SixNimmtRow[]; after: SixNimmtRow[]; slot: number }
export interface ResolutionBatch { key: string; resolution: SixNimmtTurnResolution; scenes: PlacementScene[] }
export const styleNames: Record<PlayStyle, string> = { b: 'B · 霓虹竞技场', c: 'C · 牧场派对' };
export const styleStorageKey = 'gamebus.sixnimmt.play-style';
export type PresentedScores = Record<string, { totalPenalty: number; roundPenalty: number }>;
/** Delay only the display of already-recorded penalties; game scores remain authoritative. */
export function scoresBeforePlacements(players: GameSnapshot['playerData'], placements: SixNimmtPlacement[]): PresentedScores {
  const scores = Object.fromEntries(Object.entries(players).map(([id, player]) => [id, { totalPenalty: player.totalPenalty, roundPenalty: player.roundPenalty }]));
  for (const placement of placements) {
    const score = scores[placement.playerID];
    if (score) { score.totalPenalty -= placement.penalty; score.roundPenalty -= placement.penalty; }
  }
  return scores;
}
export function scoreAfterPlacement(scores: PresentedScores, placement: SixNimmtPlacement): PresentedScores {
  const before = scores[placement.playerID];
  if (!before || !placement.penalty) return scores;
  return { ...scores, [placement.playerID]: { totalPenalty: before.totalPenalty + placement.penalty, roundPenalty: before.roundPenalty + placement.penalty } };
}
export function storedPlayStyle(): PlayStyle {
  try { return localStorage.getItem(styleStorageKey) === 'b' ? 'b' : 'c'; } catch { return 'c'; }
}
const rowsCopy = (rows: SixNimmtRow[]) => rows.map(row => ({ ...row, cards: [...row.cards] }));
const samePlacement = (a: SixNimmtPlacement, b: SixNimmtPlacement) => a.card === b.card && a.playerID === b.playerID && a.rowIndex === b.rowIndex && a.kind === b.kind && a.penalty === b.penalty;

/** Reconstruct public visual positions from server records, without deciding a move or score. */
export function resolutionScenes(resolution: SixNimmtTurnResolution, start = 0): PlacementScene[] {
  const rows = rowsCopy(resolution.rowsBefore), scenes: PlacementScene[] = [];
  for (const [index, placement] of resolution.placements.entries()) {
    const row = rows[placement.rowIndex];
    if (!row || placement.card < 1 || placement.card > 104 || !['place', 'low', 'sixth'].includes(placement.kind)) return [];
    const before = rowsCopy(rows), slot = placement.kind === 'place' ? Math.min(4, row.cards.length) : 0;
    row.cards = placement.kind === 'place' ? [...row.cards, placement.card] : [placement.card];
    row.bullheads = row.cards.reduce((total, card) => total + bullheads(card), 0);
    if (index >= start) scenes.push({ key: resolution.resolutionID + ':' + index, placement, before, after: rowsCopy(rows), slot });
  }
  return scenes;
}
export function confirmedResolution(before: GameSnapshot, after: GameSnapshot): ResolutionBatch | undefined {
  if (before.matchID !== after.matchID || before.roomID !== after.roomID || after.seq <= before.seq) return;
  const current = after.roomData.lastResolution, previous = before.roomData.lastResolution;
  if (!current || current.roundNo !== before.roomData.roundNo || current.turnNo !== before.roomData.turnNo && current.resolutionID !== previous?.resolutionID) return;
  const same = previous?.resolutionID === current.resolutionID;
  const start = same ? previous!.placements.length : 0;
  if (current.placements.length <= start || same && previous!.placements.some((placement, index) => !samePlacement(placement, current.placements[index]))) return;
  const scenes = resolutionScenes(current, start);
  return scenes.length ? { key: after.matchID + ':' + current.resolutionID, resolution: current, scenes } : undefined;
}
