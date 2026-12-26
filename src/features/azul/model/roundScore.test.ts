import { describe, expect, it } from 'vitest';
import type { AzulRoomData, AzulRoundResult } from '@/api/generated/game-platform';
import { playerRoundScore } from './roundScore';

describe('Azul authoritative round display', () => {
  it('uses the server preview while drafting and the actual result after settlement', () => {
    const preview = { before: 8, after: 11, gain: 5, penalty: 2 } as AzulRoundResult;
    const actual = { before: 8, after: 14, gain: 8, penalty: 2 } as AzulRoundResult;
    const data = { gameStatus: 'drafting', roundPreview: { me: preview }, roundResults: { me: actual } } as unknown as AzulRoomData;
    expect(playerRoundScore(data, 'me')).toEqual({ estimated: true, result: preview, delta: 3 });
    data.gameStatus = 'round_result';
    expect(playerRoundScore(data, 'me')).toEqual({ estimated: false, result: actual, delta: 6 });
  });
  it('does not fabricate a score for an older server that omits the preview', () => {
    const data = { gameStatus: 'drafting', roundResults: {} } as AzulRoomData;
    expect(playerRoundScore(data, 'me')).toBeUndefined();
  });
});
