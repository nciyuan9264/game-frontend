import { CELLS as BOARD_CELLS, LOCATIONS, UNITS, type UnitId } from '../../model';
import { point } from '../Board';

// Rendering coordinates only. Cell IDs and unit identities remain those of the server.
export type Kind = UnitId;
export type Side = 'you' | 'enemy';
export type Unit = { id: string; kind: Kind; side: Side; cell: string; stack: number };
export const CELLS = BOARD_CELLS.map(cell => ({
  id: cell.key, label: cell.label, x: point(cell.key).x * 390 / 560,
  y: point(cell.key).y * 425 / 598,
}));
export const CELL = Object.fromEntries(CELLS.map(cell => [cell.id, cell]));
export const SITES = LOCATIONS;
export const KIND = UNITS;
export type AttackSnapshot = { attacker: Unit; defender: Unit; destroyed: boolean };
export type Effect = {
  id: number; kind: string; side: Side; from: string; to: string;
  unit?: string; unitKind?: Kind; attack?: AttackSnapshot;
  before?: number; count?: number; round?: number; reshuffled?: boolean; preview?: boolean;
  path?: string[]; keep?: Unit[];
};
export type Game = {
  units: Unit[]; controls: Record<string, Side>;
  hand: { kind: Kind; used: boolean }[];
};
