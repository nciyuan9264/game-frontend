import { describe, it, expect } from 'vitest';
import fixtures from '@/features/dev-preview/goldminer-fixtures.json';
import { parseServerMessage } from './session';
import { createClientCommand } from '@/features/game-core/model/realtime';
describe('goldminer authoritative protocol', () => {
    it('accepts real engine phases and rejects invalid motion', () => { for (const f of fixtures) {
        const parsed = parseServerMessage(JSON.stringify(f.view));
        expect(parsed, f.key).toBeDefined();
    } ; const f = structuredClone(fixtures.find(f => f.key === 'play-1')!.view) as any; f.view.goldminer.roomData.miners['preview-player'].hook.length = -1; expect(parseServerMessage(JSON.stringify(f))).toBeUndefined(); });
    it('sends round intent without client collision or income', () => { const command = createClientCommand('goldminer', 'm', 'c', 'game_drop', { round: 2 }); expect(command.payload).toEqual({ goldminer: { drop: { round: 2 } } }); expect(command.schemaVersion).toBe(2); });
    it('rejects unrelated game snapshots', () => { expect(parseServerMessage(JSON.stringify({ schemaVersion: 2, type: 'ROOM_SYNC', roomID: 'r', matchID: 'm', seq: 1, view: { yahtzee: {} } }))).toBeUndefined(); });
});
