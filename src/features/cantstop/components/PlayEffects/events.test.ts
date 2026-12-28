import { describe, expect, it } from 'vitest';
import states from '../../../dev-preview/game-ui-states.json';
import { parseServerMessage, type GameSnapshot } from '../../model/session';
import { confirmedClimb } from './events';
const snapshots = states as unknown as Record<string, { phase: string; view: object }[]>;
function snapshot(phase: string) { return parseServerMessage(JSON.stringify(snapshots.cantstop.find(state => state.phase === phase)!.view)) as GameSnapshot; }
function bank() {
  const before = snapshot('decide'), after = structuredClone(before); after.seq += 1;
  const entry = { id: 3, turnNumber: 1, rollNumber: 1, kind: 'bank' as const, playerID: before.playerId, columns: [], gain: 2, automatic: false };
  after.roomData.activityLog.push(entry); after.roomData.lastAction = entry; after.roomData.gameStatus = 'banked';
  after.playerData[before.playerId].savedProgress = { ...before.roomData.runners }; after.playerData[before.playerId].savedStepCount = 2;
  after.roomData.runners = {}; after.roomData.dice = []; return { before, after };
}
describe('Can’t Stop authoritative motion events', () => {
  it('does not turn a selection or a repeated snapshot into an advance', () => {
    const before = snapshot('choose'), after = structuredClone(before); after.seq += 1;
    expect(confirmedClimb(before, after)).toBeUndefined(); expect(confirmedClimb(before, before)).toBeUndefined();
  });
  it('uses the newly confirmed runner positions and actual step count', () => {
    const before = snapshot('choose'), after = snapshot('decide'); after.seq += 1;
    expect(confirmedClimb(before, after)).toMatchObject({ kind: 'advance', amount: 2, from: { 3: 0, 5: 0 }, to: { 3: 1, 5: 1 }, claims: [] });
  });
  it('credits a bank only after saved state and the bank record arrive', () => {
    const { before, after } = bank(); expect(confirmedClimb(before, after)).toMatchObject({ kind: 'bank', amount: 2, playerID: before.playerId, claims: [] });
    expect(before.playerData[before.playerId].savedStepCount).toBe(0);
  });
  it('does not claim a summit until the authoritative ownership changes', () => {
    const { before, after } = bank(); before.roomData.runners[3] = 5;
    before.roomData.turnGain = 6; after.playerData[before.playerId].savedProgress[3] = 5;
    after.playerData[before.playerId].savedStepCount = 6; after.roomData.lastAction!.gain = 6;
    expect(confirmedClimb(before, after)?.claims).toEqual([]);
    after.roomData.claimedBy[3] = before.playerId; expect(confirmedClimb(before, after)?.claims).toEqual([3]);
  });
  it('handles the engine’s roll and bust records as one outcome', () => {
    const before = snapshot('decide'), after = structuredClone(before); after.seq += 1;
    const roll = { id: 3, turnNumber: 1, rollNumber: 2, kind: 'roll' as const, playerID: before.playerId, columns: [], gain: 0, automatic: false };
    const bust = { ...roll, id: 4, kind: 'bust' as const, gain: -2 };
    after.roomData.activityLog.push(roll, bust); after.roomData.lastAction = bust; after.roomData.gameStatus = 'bust'; after.roomData.lostGain = 2; after.roomData.runners = {};
    expect(confirmedClimb(before, after)).toMatchObject({ kind: 'bust', amount: 2, from: { 3: 1, 5: 1 } });
    expect(after.playerData).toEqual(before.playerData);
  });
  it('ignores a different match, older frames and bulk history restoration', () => {
    const { before, after } = bank(); expect(confirmedClimb(after, before)).toBeUndefined();
    const old = structuredClone(after); old.matchID = 'other'; expect(confirmedClimb(before, old)).toBeUndefined();
    const bulk = snapshot('banked'); bulk.seq += 1; expect(confirmedClimb(before, bulk)).toBeUndefined();
  });
});
