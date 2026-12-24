import { describe, expect, it } from 'vitest';
import fixtures from '@/features/dev-preview/catan-fixtures.json';
import { createClientCommand } from '@/features/game-core/model/realtime';
import { parseServerMessage } from './session';
const envelope = () => ({ schemaVersion: 2, type: 'ROOM_SYNC', roomID: 'room', matchID: 'match', seq: 2, view: { catan: structuredClone(fixtures.play) } });
describe('Catan authoritative contract', () => {
  it('accepts real engine player snapshots', () => { const data = parseServerMessage(JSON.stringify(envelope())); expect(data?.type).toBe('ROOM_SYNC'); if (data?.type === 'ROOM_SYNC') { expect(data.roomData.board.vertices).toHaveLength(54); expect(data.self?.resources).toHaveLength(5); } });
  it('rejects malformed private vectors and maps', () => { const message = envelope(); message.view.catan.self.resources.pop(); expect(parseServerMessage(JSON.stringify(message))).toBeUndefined(); const bad = envelope(); bad.view.catan.roomData.board.vertices.pop(); expect(parseServerMessage(JSON.stringify(bad))).toBeUndefined(); });
  it('fences commands in the typed Catan union', () => { const payload = { turnNumber: 7, phaseVersion: 9, building: 'road', target: 0 }; const command = createClientCommand('catan', 'match', 'command', 'game_build', payload); expect(command.payload).toEqual({ catan: { build: payload } }); expect(command.matchID).toBe('match'); });
});
