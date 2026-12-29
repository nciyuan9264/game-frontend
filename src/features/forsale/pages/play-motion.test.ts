import { describe, expect, it } from 'vitest';
import fixtures from '@/features/dev-preview/game-ui-states.json';
import { parseServerMessage, type GameSnapshot } from '../model/session';
import { confirmedPlayEvents } from './play-motion';
function snapshot(key: string): GameSnapshot {
  const frame = fixtures.forsale.find(state => state.key === key)!;
  const data = parseServerMessage(JSON.stringify(frame.view));
  if (data?.type !== 'ROOM_SYNC') throw Error('Missing fixture ' + key);
  return data;
}
function next(before: GameSnapshot) { return { ...structuredClone(before), seq: before.seq + 1 }; }
describe('For Sale confirmed play feedback', () => {
  it('flies only the added bid, and does not change the authoritative snapshot', () => {
    const before = snapshot('auction'), id = before.playerId;
    before.playerData[id].bid = 3; before.playerData[id].coins = 11;
    const after = next(before); after.playerData[id].bid = 5; after.playerData[id].coins = 9;
    after.roomData.actionLog.push({ id: 1, round: 1, phase: 'auction', kind: 'bid', playerID: id, source: 'human', amount: 5 });
    const original = structuredClone(after);
    expect(confirmedPlayEvents(before, after)).toEqual([{ key: `${after.matchID}:1`, kind: 'bid', playerID: id, amount: 2 }]);
    expect(after).toEqual(original);
  });
  it('uses the awarded property and rounds an odd refund upward', () => {
    const before = snapshot('auction'), id = before.playerId; before.playerData[id].bid = 3;
    const after = next(before), property = before.roomData.propertyMarket[0];
    after.roomData.actionLog.push({ id: 1, round: 1, phase: 'auction', kind: 'pass', playerID: id, source: 'human', property, paid: 1 });
    expect(confirmedPlayEvents(before, after)[0]).toMatchObject({ kind: 'purchase', property, amount: 1, returned: 2 });
    expect(property).not.toBe(before.roomData.propertyMarket.at(-1));
  });
  it('never exposes an opponent locked property in feedback', () => {
    const before = snapshot('sellSelect'), id = before.roomData.playerOrder[1], after = next(before);
    after.playerData[id].locked = true; after.playerData[id].lockedProperty = 28;
    after.roomData.actionLog.push({ id: 65, round: 1, phase: 'sellSelect', kind: 'lockSale', playerID: id, source: 'ai' });
    expect(confirmedPlayEvents(before, after)[0]).toMatchObject({ kind: 'lock', playerID: id, property: undefined });
  });
  it('takes revealed cheque amounts from the real sale record', () => {
    const before = snapshot('sellSelect'), after = snapshot('sellReveal'); after.seq = before.seq + 1;
    const firstSale = after.roomData.actionLog.find(a => a.kind === 'sell')!;
    before.roomData.actionLog = after.roomData.actionLog.filter(a => a.id < firstSale.id - 1);
    const events = confirmedPlayEvents(before, after);
    expect(events.filter(e => e.kind === 'reveal').map(e => [e.playerID, e.property, e.amount])).toEqual(after.roomData.sales.at(-1)!.trades.map(t => [t.playerID, t.property, t.amount]));
    expect(events.some(e => e.kind === 'lock')).toBe(false);
  });
  it('does not replay unchanged, restored or different-match history', () => {
    const before = snapshot('auction'), after = next(before);
    after.roomData.actionLog.push({ id: 1, round: 1, phase: 'auction', kind: 'bid', playerID: after.playerId, source: 'human', amount: 2 });
    expect(confirmedPlayEvents(before, { ...after, seq: before.seq })).toEqual([]);
    expect(confirmedPlayEvents(before, { ...after, seq: before.seq + 3 })).toEqual([]);
    expect(confirmedPlayEvents(before, { ...after, matchID: 'another-match' })).toEqual([]);
  });
});
