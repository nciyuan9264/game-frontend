import type { GameSnapshot } from '../../model/session';
import { COLUMNS, progressAt, savedProgress } from '../../model/board';

export type ClimbEvent = {
  key: string; kind: 'advance' | 'bank' | 'bust'; playerID: string; amount: number;
  from: Record<number, number>; to: Record<number, number>; claims: number[];
};

/** One authoritative command outcome, including the roll+bust pair emitted by the engine. */
export function confirmedClimb(before: GameSnapshot, after: GameSnapshot): ClimbEvent | undefined {
  if (before.roomID !== after.roomID || before.matchID !== after.matchID || after.seq <= before.seq
    || before.roomData.turnNumber !== after.roomData.turnNumber || after.roomData.gameStatus === 'end') return;
  const lastID = before.roomData.activityLog.at(-1)?.id ?? 0;
  const entries = after.roomData.activityLog.filter(entry => entry.id > lastID);
  const entry = entries.at(-1);
  if (!entry || !['advance', 'bank', 'bust'].includes(entry.kind) || entry.playerID !== before.roomData.currentPlayer) return;
  const rollBust = entries.length === 2 && entries[0].kind === 'roll' && entry.kind === 'bust'
    && entries[0].playerID === entry.playerID && entries[0].rollNumber === entry.rollNumber;
  if (entries.length !== 1 && !rollBust || entries.some((item, index) => item.id !== lastID + index + 1)) return;
  const saved = savedProgress(before.playerData[entry.playerID]);
  const from: Record<number, number> = {}, to: Record<number, number> = {};
  for (const column of COLUMNS) {
    const old = progressAt(before.roomData.runners, column) || progressAt(saved, column);
    const next = progressAt(after.roomData.runners, column);
    if (entry.kind === 'advance' && next > old) { from[column] = old; to[column] = next; }
    else if (entry.kind !== 'advance' && progressAt(before.roomData.runners, column)) {
      from[column] = progressAt(before.roomData.runners, column); to[column] = from[column];
    }
  }
  const claims = COLUMNS.filter(column => after.roomData.claimedBy[column] === entry.playerID
    && before.roomData.claimedBy[column] !== entry.playerID);
  return { key: `${after.matchID}:${after.seq}:${entry.id}`, kind: entry.kind as ClimbEvent['kind'], playerID: entry.playerID,
    amount: entry.kind === 'bust' ? Math.max(0, after.roomData.lostGain, -entry.gain) : Math.max(0, entry.gain), from, to, claims };
}
