import { describe, expect, it } from 'vitest';
import { createClientCommand } from '@/features/game-core/model/realtime';
import { parseServerMessage } from './session';
import { emptyBoard } from './types';

const envelope = () => ({ schemaVersion: 2, type: 'ROOM_SYNC', roomID: 'test', matchID: 'match-1', seq: '2', view: { azul: { playerId: '1', ownerID: '1', visibility: 'public', playerData: { '1': emptyBoard(), '2': emptyBoard() }, roomData: { gameStatus: 'drafting', playerOrder: ['1', '2'], players: {}, factories: Array.from({ length: 5 }, () => []), currentPlayer: '1', nextStarter: '1', round: 1, turnNumber: 1, center: [], firstAvailable: true, bagCount: 80 } } } });
describe('Azul wire contract', () => {
  it('serializes the atomic draft without client-supplied counts or scores', () => {
    const cmd = createClientCommand('azul', 'match-1', 'cmd-1', 'game_take_tiles', { source: -1, color: 0, row: 2 });
    expect(cmd.payload).toEqual({ azul: { takeTiles: { source: -1, color: 0, row: 2 } } });
  });
  it('parses Azul snapshots and normalizes optional collections', () => {
    const snapshot = parseServerMessage(JSON.stringify(envelope()));
    expect(snapshot?.seq).toBe(2);
    expect(snapshot?.type === 'ROOM_SYNC' && snapshot.roomData.legalMoves).toEqual([]);
  });
  it('rejects a different game union, malformed boards and unknown phases', () => {
    expect(parseServerMessage(JSON.stringify({ ...envelope(), view: { splendor: {} } }))).toBeUndefined();
    const wrong = envelope(); wrong.view.azul.roomData.gameStatus = 'invented';
    expect(parseServerMessage(JSON.stringify(wrong))).toBeUndefined();
    const board = envelope(); board.view.azul.playerData['1'].wall = [];
    expect(parseServerMessage(JSON.stringify(board))).toBeUndefined();
  });
});
