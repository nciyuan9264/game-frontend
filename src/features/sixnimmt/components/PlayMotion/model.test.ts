import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { SixNimmtTurnResolution } from '@/api/generated/game-platform';
import { parseServerMessage, type GameSnapshot } from '../../model/session';
import { confirmedResolution, resolutionScenes, scoreAfterPlacement, scoresBeforePlacements, storedPlayStyle, styleStorageKey } from './model';

const frame = JSON.parse(readFileSync('src/features/dev-preview/game-ui-states.json', 'utf8')).sixnimmt.find((state: { key: string }) => state.key === 'selecting').view;
function data(): GameSnapshot { return parseServerMessage(JSON.stringify(structuredClone(frame))) as GameSnapshot; }
function resolution(self: string): SixNimmtTurnResolution {
  return { resolutionID: 'r1-t2', roundNo: 1, turnNo: 2,
    rowsBefore: [{ index: 0, cards: [24, 25, 26, 28, 30], bullheads: 8 }, { index: 1, cards: [34, 41, 46], bullheads: 3 }, { index: 2, cards: [85, 86], bullheads: 3 }, { index: 3, cards: [102, 103], bullheads: 2 }],
    selections: [{ playerID: self, card: 36 }, { playerID: 'ai', card: 44 }, { playerID: 'ai2', card: 87 }],
    placements: [{ playerID: self, card: 36, rowIndex: 0, kind: 'sixth', collectedCards: [24, 25, 26, 28, 30], penalty: 8 }, { playerID: 'ai', card: 44, rowIndex: 0, kind: 'place', collectedCards: [], penalty: 0 }, { playerID: 'ai2', card: 87, rowIndex: 2, kind: 'place', collectedCards: [], penalty: 0 }],
    rowsAfter: [], complete: true };
}
describe('Six Nimmt confirmed presentation records', () => {
  it('uses the recorded order and collects only the original five cards', () => {
    const result = resolution('self'), original = structuredClone(result), scenes = resolutionScenes(result);
    expect(scenes.map(scene => scene.placement.card)).toEqual([36, 44, 87]);
    expect(scenes[0].placement.penalty).toBe(8); expect(scenes[0].placement.collectedCards).toEqual([24, 25, 26, 28, 30]);
    expect(scenes[1].before[0].cards).toEqual([36]); expect(scenes[1].slot).toBe(1);
    expect(scenes[0].after[0].cards).toEqual([36]); expect(scenes[0].after[0].bullheads).toBe(1);
    expect(scenes[1].after[0].cards).toEqual([36, 44]); expect(scenes[1].after[0].bullheads).toBe(6);
    expect(scenes[2].before[2].cards).toEqual([85, 86]); expect(scenes[2].after[2].cards).toEqual([85, 86, 87]);
    expect(result).toEqual(original);
  });
  it('plays only appended records after a paused human row choice', () => {
    const before = data(); before.roomData.roundNo = 1; before.roomData.turnNo = 2;
    before.roomData.lastResolution = resolution(before.playerId); before.roomData.lastResolution.placements = before.roomData.lastResolution.placements.slice(0, 1);
    const after = structuredClone(before); after.seq++; after.roomData.lastResolution = resolution(before.playerId); after.roomData.turnNo++;
    expect(confirmedResolution(before, after)?.scenes.map(scene => scene.placement.card)).toEqual([44, 87]);
    expect(confirmedResolution(after, { ...after, seq: after.seq + 1 })).toBeUndefined();
  });
  it('ignores stale, different-match and prior-turn history', () => {
    const before = data(); before.roomData.roundNo = 1; before.roomData.turnNo = 3;
    const after = structuredClone(before); after.seq++; after.roomData.lastResolution = resolution(before.playerId);
    expect(confirmedResolution(before, after)).toBeUndefined(); after.roomData.turnNo = 2;
    expect(confirmedResolution(before, { ...after, matchID: 'another' })).toBeUndefined();
    expect(confirmedResolution(before, { ...after, seq: before.seq })).toBeUndefined();
  });
  it('does not invent a row when a presentation record is invalid', () => {
    const result = resolution('self'); result.placements[0].rowIndex = 8;
    expect(resolutionScenes(result)).toEqual([]);
  });
  it('uses the pasture default and safely reads the local style preference', () => {
    localStorage.removeItem(styleStorageKey); expect(storedPlayStyle()).toBe('c');
    localStorage.setItem(styleStorageKey, 'b'); expect(storedPlayStyle()).toBe('b');
    localStorage.setItem(styleStorageKey, 'invalid'); expect(storedPlayStyle()).toBe('c'); localStorage.removeItem(styleStorageKey);
  });
});

describe('Six Nimmt score presentation', () => {
 it('withholds only unlanded recorded penalties, then applies each exactly once to display values', () => {
  const state=data(),id=state.playerId,placement=resolution(id).placements[0];state.playerData[id].totalPenalty=20;state.playerData[id].roundPenalty=12;
  const original=structuredClone(state.playerData),before=scoresBeforePlacements(state.playerData,[placement]);expect(before[id]).toEqual({totalPenalty:12,roundPenalty:4});
  const after=scoreAfterPlacement(before,placement);expect(after[id]).toEqual({totalPenalty:20,roundPenalty:12});expect(before[id]).toEqual({totalPenalty:12,roundPenalty:4});expect(state.playerData).toEqual(original);
 });
 it('keeps already completed penalties when a paused resolution appends a new placement', () => {
  const state=data(),id=state.playerId,placement={...resolution(id).placements[0],penalty:3};state.playerData[id].totalPenalty=11;state.playerData[id].roundPenalty=11;
  const before=scoresBeforePlacements(state.playerData,[placement]);expect(before[id].totalPenalty).toBe(8);expect(scoreAfterPlacement(before,placement)[id].totalPenalty).toBe(11);
 });
});
