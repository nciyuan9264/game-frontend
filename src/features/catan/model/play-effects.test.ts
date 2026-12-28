import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { confirmedPlayEffect } from './play-effects';
import type { GameSnapshot } from './session';

const states = JSON.parse(readFileSync('src/features/dev-preview/game-ui-states.json', 'utf8')).catan;
export function effectSnapshot(): GameSnapshot {
  const frame = structuredClone(states.find((state: { key: string }) => state.key === 'action').view);
  const data = { ...frame.view.catan, roomID: frame.roomID, matchID: frame.matchID, seq: frame.seq, type: 'ROOM_SYNC' } as GameSnapshot;
  data.self!.resources = [5, 2, 2, 2, 2];
  return data;
}
export function effectAfter(before: GameSnapshot, kind: string, target = 0): GameSnapshot {
  const after = structuredClone(before); after.seq++;
  after.roomData.activityLog.push({ id: (before.roomData.activityLog.at(-1)?.id ?? 0) + 1, kind, target, playerID: before.playerId, turnNumber: before.roomData.turnNumber, message: '操作已完成' });
  return after;
}
describe('Catan authoritative visual events', () => {
  it('describes only the newly built road and settled resource cost', () => {
    const before = effectSnapshot(), target = before.roomData.board.edges.find(edge => !edge.owner)!.id;
    const after = effectAfter(before, 'build_road', target); after.roomData.board.edges[target].owner = after.playerId;
    after.self!.resources[0]--; after.self!.resources[1]--;
    const event = confirmedPlayEffect(before, after)!;
    expect(event.roads).toEqual([target]); expect(event.buildings).toEqual([]); expect(event.resources).toEqual([-1, -1, 0, 0, 0]);
    expect(confirmedPlayEffect(after, { ...after, seq: after.seq + 1 })).toBeUndefined();
  });
  it('keeps server dice and actual resource receipts in a roll event', () => {
    const before = effectSnapshot(), after = effectAfter(before, 'roll'); after.roomData.dice = [4, 5]; after.self!.resources[2]++;
    expect(confirmedPlayEffect(before, after)).toMatchObject({ rollTotal: 9, resources: [0, 0, 1, 0, 0] });
  });
  it('highlights a city upgrade and public score increase', () => {
    const before = effectSnapshot(), target = before.roomData.board.vertices.find(vertex => vertex.owner === before.playerId && vertex.level === 1)!.id;
    const after = effectAfter(before, 'build_city', target); after.roomData.board.vertices[target].level = 2; after.playerData[after.playerId].score++;
    expect(confirmedPlayEffect(before, after)).toMatchObject({ buildings: [target], scores: { [after.playerId]: 1 } });
  });
  it('reveals a purchased card only from its private authoritative change', () => {
    const before = effectSnapshot(), after = effectAfter(before, 'buy_development'); after.self!.newDevelopment[2]++;
    expect(confirmedPlayEffect(before, after)?.purchasedCard).toBe(2);
    after.roomData.activityLog.at(-1)!.playerID = after.roomData.playerOrder.find(id => id !== after.playerId)!;
    expect(confirmedPlayEffect(before, after)).toBeUndefined();
  });
  it('ignores stale, different-match and batched catch-up snapshots', () => {
    const before = effectSnapshot(), after = effectAfter(before, 'roll'); after.roomData.dice = [3, 3];
    expect(confirmedPlayEffect(before, { ...after, seq: before.seq })).toBeUndefined();
    expect(confirmedPlayEffect(before, { ...after, matchID: 'other-match' })).toBeUndefined();
    expect(confirmedPlayEffect(before, effectAfter(after, 'end_turn'))).toBeUndefined();
  });
  it('does not generate feedback for a peer response with no visible change', () => {
    const before = effectSnapshot(); expect(confirmedPlayEffect(before, effectAfter(before, 'respond_trade'))).toBeUndefined();
  });
});
