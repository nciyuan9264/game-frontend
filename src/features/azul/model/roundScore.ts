import type { AzulRoomData, AzulRoundResult } from '@/api/generated/game-platform';

export interface RoundScore { result: AzulRoundResult; estimated: boolean; delta: number }
export function playerRoundScore(data: AzulRoomData, playerID: string): RoundScore | undefined {
  const estimated = data.gameStatus === 'drafting';
  const result = estimated ? data.roundPreview?.[playerID] : data.roundResults[playerID];
  return result ? { result, estimated, delta: result.after - result.before } : undefined;
}
export const signedScore = (value: number) => value > 0 ? `+${value}` : `${value}`;
