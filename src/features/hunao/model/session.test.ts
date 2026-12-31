import { describe, expect, it } from 'vitest';
import states from '@/features/dev-preview/game-ui-states.json';
import { athletes } from './catalog';
import type { HunaoRoomView } from '@/api/generated/game-platform';
const samples = (states as unknown as Record<string, {key:string;view:unknown}[]>).hunao;
import { parseServerMessage } from './session';
describe('Hunao authoritative protocol', () => {
  it('reads every actual engine phase and keeps 36 stable athlete IDs', () => {
    expect(new Set(athletes.map(a => a.id)).size).toBe(36);
    for (const state of samples) expect(parseServerMessage(JSON.stringify(state.view))?.type).toBe('ROOM_SYNC');
  });
  it('rejects a different game union and invalid positions', () => {
    const sample = structuredClone(samples.find(s => s.key === 'race-main')!.view) as {view:{hunao:HunaoRoomView}};
    sample.view.hunao.roomData.race!.racers[0].pos = 31;
    expect(parseServerMessage(JSON.stringify(sample))).toBeUndefined();
    expect(parseServerMessage(JSON.stringify({ ...sample, view: { yahtzee: sample.view.hunao } }))).toBeUndefined();
  });
});
