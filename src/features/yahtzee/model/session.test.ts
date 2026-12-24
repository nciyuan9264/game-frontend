import { describe, expect, it } from 'vitest';
import fixtures from '@/features/dev-preview/yahtzee-fixtures.json';
import { createClientCommand } from '@/features/game-core/model/realtime';
import { parseServerMessage, type PendingCommand } from './session';
import { confirmsCommand } from './selectors';
const envelope = () => ({ schemaVersion: 2, type: 'ROOM_SYNC', roomID: 'PREVIEW-YAHTZEE', matchID: 'preview-yahtzee-r1', seq: '4', view: { yahtzee: structuredClone(fixtures.roll) } });
describe('Yahtzee authoritative messages', () => {
  it('accepts real public views and rejects invalid dice, held states and missing players', () => {
    const data = envelope(); expect(parseServerMessage(JSON.stringify(data))?.type).toBe('ROOM_SYNC');
    data.view.yahtzee.roomData.dice[0] = 7; expect(parseServerMessage(JSON.stringify(data))).toBeUndefined();
    const missing = envelope(); missing.view.yahtzee.roomData.playerOrder.push('missing'); expect(parseServerMessage(JSON.stringify(missing))).toBeUndefined();
    const held = envelope(); held.view.yahtzee.roomData.held.pop(); expect(parseServerMessage(JSON.stringify(held))).toBeUndefined();
  });
  it('serializes game actions into the typed Yahtzee union', () => {
    const payload = { turnNumber: 1, phaseVersion: 3, category: 'chance' };
    expect(createClientCommand('yahtzee', 'match', 'cmd', 'game_score', payload).payload).toEqual({ yahtzee: { score: payload } });
    expect(createClientCommand('yahtzee', 'match', 'cmd', 'game_hold_die', { turnNumber: 1, phaseVersion: 3, index: 0 }).payload).toEqual({ yahtzee: { holdDie: { turnNumber: 1, phaseVersion: 3, index: 0 } } });
  });
  it('requires a new actor action to confirm a pending game command', () => {
    const before = parseServerMessage(JSON.stringify(envelope()))!; if (before.type !== 'ROOM_SYNC') throw new Error('fixture');
    const command = { type: 'game_score', before } as PendingCommand;
    const next = structuredClone(before); next.seq += 1;
    expect(confirmsCommand(command, next)).toBe(false);
    const action = { ...next.roomData.activityLog[0], id: 2, kind: 'score', playerID: 'ai_001' };
    next.roomData.activityLog.push(action); expect(confirmsCommand(command, next)).toBe(false);
    next.roomData.activityLog.at(-1)!.playerID = next.playerId; expect(confirmsCommand(command, next)).toBe(true);
  });
});
