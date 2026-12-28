import type { CarcassonneAction, CarcassonneClaim } from '@/api/generated/game-platform';
import { tileFeatures } from './catalog';
import type { Feature, Tile } from './types';

export interface BoardObservation {
  matchID: string; seq: number; selfID: string; currentPlayer: string;
  actions: CarcassonneAction[]; live: boolean;
}
export interface BoardMotionSnapshot { observation: BoardObservation; tiles: Tile[]; claims: CarcassonneClaim[] }
export interface BoardMotionEvent { id: number; kind: 'tile' | 'meeple'; tile: Tile; owner: string; feature?: Feature }
export interface BoardCamera { x: number; y: number; scale: number }
export const boardTileKey = (tile: Pick<Tile, 'x' | 'y'>) => `${tile.x},${tile.y}`;
export const boardClaimKey = (tile: Pick<Tile, 'x' | 'y'>, feature: string, owner: string) => `${boardTileKey(tile)}|${feature}|${owner}`;
export const BOARD_MOTION = { tile: 560, meeple: 480, hold: 320, receipt: 1800, manualPause: 2200, maxQueue: 4 };
export const smoothBoardMotion = (progress: number) => { const t = Math.max(0, Math.min(1, progress)); return t * t * (3 - 2 * t); };
/** The viewing limit is independent of the default 48px placement scale. */
export const boardMinimumZoom = (fitScale: number) => Math.max(.005, Math.min(.1, fitScale * .5));

/** Animate confirmed actions, never preview choices or an initial/reconnected history. */
export function collectBoardMotions(before: BoardMotionSnapshot, after: BoardMotionSnapshot): BoardMotionEvent[] {
  const a = before.observation, b = after.observation;
  if (!a.live || !b.live || a.matchID !== b.matchID || a.selfID !== b.selfID || b.seq <= a.seq || after.tiles.length < before.tiles.length) return [];
  const previousID = Math.max(0, ...a.actions.map(action => action.id));
  const actions = b.actions.filter(action => action.id > previousID).sort((x, y) => x.id - y.id);
  if (!actions.length || actions.length > 8 || actions[0].id !== previousID + 1) return [];
  return actions.flatMap<BoardMotionEvent>(action => {
    if (action.kind === 'place' && action.tile) {
      const tile = after.tiles.find(tile => boardTileKey(tile) === boardTileKey(action.tile!) && tile.type === action.tile!.type && tile.rot === action.tile!.rot);
      return tile && !before.tiles.some(value => boardTileKey(value) === boardTileKey(tile)) ? [{ id: action.id, kind: 'tile' as const, tile, owner: action.playerID }] : [];
    }
    if (action.kind !== 'claim' || !action.feature) return [];
    const place = b.actions.find(value => value.kind === 'place' && value.turnNumber === action.turnNumber && value.playerID === action.playerID && value.tile);
    const tile = place?.tile && after.tiles.find(tile => boardTileKey(tile) === boardTileKey(place.tile!));
    const feature = tile && tileFeatures(tile).find(feature => feature.id === action.feature);
    return tile && feature ? [{ id: action.id, kind: 'meeple' as const, tile, feature, owner: action.playerID }] : [];
  });
}

/** Move only when the action is outside the central readable area; preserve user zoom. */
export function boardFocusCamera(camera: BoardCamera, tile: Tile, size: { width: number; height: number }) {
  const x = tile.x * 72 + 36, y = tile.y * 72 + 36;
  const dx = (x - camera.x) * camera.scale, dy = (y - camera.y) * camera.scale;
  const safeX = Math.max(12, size.width / 2 - Math.min(96, size.width * .28));
  const safeY = Math.max(12, size.height / 2 - Math.min(80, size.height * .28));
  if (Math.abs(dx) <= safeX && Math.abs(dy) <= safeY) return { camera, duration: 0 };
  return { camera: { x, y, scale: camera.scale }, duration: Math.min(900, Math.max(520, Math.hypot(dx, dy) * 1.25)) };
}
