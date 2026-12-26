import { playerRoundScore } from '../../model/roundScore';
import type { GameSnapshot } from '../../model/session';
import { MotionNumber } from '../PlayMotion';

export function RoundScore({ data, playerID }: { data: GameSnapshot; playerID: string }) {
  const score = playerRoundScore(data.roomData, playerID);
  if (!score) return null;
  return <section className="az-round-forecast" aria-label={score.estimated ? '本轮预计得分' : '本轮实际得分'}>
    <header><span>{score.estimated ? '本轮预计得分' : '本轮实际得分'}</span><strong><MotionNumber value={score.delta} identity={playerID} signed /><small> 分</small></strong></header>
    <dl><div><dt>上墙</dt><dd>+{score.result.gain} 分</dd></div><div><dt>地板</dt><dd>−{score.result.penalty} 分</dd></div>
      {score.result.bonus.total > 0 && <div><dt>终局奖励</dt><dd>+{score.result.bonus.total} 分</dd></div>}
    </dl>
    {score.estimated && <p>按当前满行和地板预估，轮末结算。</p>}
  </section>;
}
