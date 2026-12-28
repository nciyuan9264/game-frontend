import { describe, expect, it } from 'vitest';
import states from '@/features/dev-preview/game-ui-states.json';
import { boardFocusCamera, boardMinimumZoom, collectBoardMotions, smoothBoardMotion, type BoardMotionSnapshot } from './board-motion';

function snapshot(key: string, seq: number): BoardMotionSnapshot {
  const frame = states.carcassonne.find(value => value.key === key)!.view, view = frame.view.carcassonne;
  return { observation: { matchID: 'test-match', seq, selfID: 'preview-player', currentPlayer: view.roomData.currentPlayer, actions: view.roomData.activityLog, live: true }, tiles: view.roomData.board, claims: view.roomData.claims };
}
describe('confirmed Carcassonne board motion', () => {
  it('allows an overview well below placement size and lowers the floor for large maps', () => {
    expect(boardMinimumZoom(1)).toBe(.1);
    expect(boardMinimumZoom(.05)).toBe(.025);
    expect(boardMinimumZoom(.001)).toBe(.005);
  });
  it('keeps the plugin action order and finds a scored meeple from its placement turn', () => {
    const events = collectBoardMotions(snapshot('place_tile', 1), snapshot('place_meeple', 2));
    expect(events.map(event => [event.id, event.kind, event.owner])).toEqual([[1, 'tile', 'preview-player'], [2, 'meeple', 'preview-player'], [3, 'tile', 'ai_001']]);
    expect(events[1].tile).toEqual(events[0].tile); expect(events[1].feature?.id).toBe('city:0');
    expect(collectBoardMotions(snapshot('place_meeple', 2), snapshot('place_meeple', 3))).toEqual([]);
  });
  it('rejects initial, disconnected, stale and skipped history without inventing placements', () => {
    const before = snapshot('place_tile', 1), after = snapshot('place_meeple', 2);
    for (const observation of [{ ...after.observation, live: false }, { ...after.observation, matchID: 'new-match' }, { ...after.observation, selfID: 'another-observer' }, { ...after.observation, seq: 1 }, { ...after.observation, actions: after.observation.actions.map(action => ({ ...action, id: action.id + 10 })) }]) expect(collectBoardMotions(before, { ...after, observation })).toEqual([]);
    expect(collectBoardMotions(before, { ...after, tiles: before.tiles })).toEqual([]);
  });
  it('centers an offscreen placement while preserving zoom and leaves readable positions alone', () => {
    const camera = { x: 36, y: 36, scale: 1.3 }, size = { width: 360, height: 280 };
    expect(boardFocusCamera(camera, { x: 0, y: 0, type: 'D', rot: 0 }, size)).toEqual({ camera, duration: 0 });
    const focus = boardFocusCamera(camera, { x: 8, y: -4, type: 'D', rot: 0 }, size);
    expect(focus.camera).toEqual({ x: 8 * 72 + 36, y: -4 * 72 + 36, scale: 1.3 });
    expect(focus.duration).toBeGreaterThanOrEqual(520); expect(focus.duration).toBeLessThanOrEqual(900);
    expect([0, .25, .5, .75, 1].map(smoothBoardMotion)).toEqual([0, .15625, .5, .84375, 1]);
  });
});
