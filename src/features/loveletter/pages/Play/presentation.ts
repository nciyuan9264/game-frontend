import type { GameSnapshot } from '../../model/session';

export type LetterMotionKind = 'draw' | 'play' | 'hit' | 'miss' | 'protect' | 'exchange' | 'out' | 'favor';
export interface LetterMotion {
  id: string;
  kind: LetterMotionKind;
  actor: string;
  target?: string;
  rank?: number;
  amount?: number;
}

/** Compare authoritative views. Never derive an opponent's secret identity. */
export function letterMotions(before: GameSnapshot, next: GameSnapshot): LetterMotion[] {
  if (before.roomID !== next.roomID || before.matchID !== next.matchID
    || next.seq <= before.seq || before.roomData.roundNo !== next.roomData.roundNo) return [];
  const known = new Set(before.roomData.activityLog.map(item => item.id));
  const motions: LetterMotion[] = [];
  for (const entry of next.roomData.activityLog.filter(item => !known.has(item.id)).slice(-12)) {
    const id = `${next.matchID}:${next.roomData.roundNo}:${entry.id}`;
    if (entry.kind === 'draw') motions.push({ id, kind: 'draw', actor: entry.playerID });
    if (entry.kind !== 'play') continue;
    motions.push({ id, kind: 'play', actor: entry.playerID, target: entry.targetPlayerID, rank: entry.cardRank });
    if (entry.cardRank === 1 && entry.success != null) motions.push({ id: `${id}:guess`, kind: entry.success ? 'hit' : 'miss', actor: entry.playerID, target: entry.targetPlayerID });
    if (entry.cardRank === 4) motions.push({ id: `${id}:protect`, kind: 'protect', actor: entry.playerID });
    if (entry.cardRank === 7 && entry.targetPlayerID) motions.push({ id: `${id}:exchange`, kind: 'exchange', actor: entry.playerID, target: entry.targetPlayerID });
  }
  for (const id of next.roomData.playerOrder) {
    const old = before.playerData[id], player = next.playerData[id];
    if (!old || !player) continue;
    if (old.alive && !player.alive) motions.push({ id: `${next.seq}:${id}:out`, kind: 'out', actor: id });
    if (player.favors > old.favors) motions.push({ id: `${next.seq}:${id}:favor`, kind: 'favor', actor: id, amount: player.favors - old.favors });
  }
  return motions;
}
