import { playerRoundScore } from '../../model/roundScore';
import type { GameSnapshot } from '../../model/session';
import { MotionNumber } from '../PlayMotion';

export function RoundScore({ data, playerID, inline = false }: { data: GameSnapshot; playerID: string; inline?: boolean }) {
  const score = playerRoundScore(data.roomData, playerID);
  if (!score) return null;
  return <section className={`az-round-forecast ${inline ? 'az-round-forecast-inline' : ''}`} aria-label={score.estimated ? '本轮预计得分' : '本轮实际得分'}>
    <span>{score.estimated ? '本轮预计' : '本轮实际'}</span><strong><MotionNumber value={score.delta} identity={playerID} signed /><small> 分</small></strong>
  </section>;
}
