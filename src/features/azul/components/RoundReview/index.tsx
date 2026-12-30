import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight, Layers3 } from 'lucide-react';
import { GameScrollRegion } from '@/components/GameUI/GameScrollRegion';
import type { GameSnapshot } from '../../model/session';
import { playerName } from '../../model/session';
import { PlayerAvatar } from '../AppShell';
import { PlayerBoard } from '../PlayerBoard';
import { signedScore } from '../../model/roundScore';
import { MotionNumber } from '../PlayMotion';

export function RoundReview({ data, initialBoardOpen, labels, onInspectPlayer, finalReview = false, artwork: suppliedArtwork, artworkName = '你' }: {
  data: GameSnapshot;
  initialBoardOpen: boolean;
  labels: boolean;
  onInspectPlayer: (id: string) => void;
  finalReview?: boolean;
  artwork?: ReactNode;
  artworkName?: string;
}) {
  const [boardOpen, setBoardOpen] = useState(initialBoardOpen);
  const d = data.roomData;
  const board = data.playerData[data.playerId];
  const artwork = suppliedArtwork ?? (board && <PlayerBoard board={board} playerID={data.playerId} name="你" moves={d.roundResults[data.playerId]?.moves} labels={labels} />);
  return <GameScrollRegion name={finalReview ? 'azul-final-wall' : 'azul-round-review'} aria-label={finalReview ? '作品墙面与末轮计分' : '轮末上墙与计分'} className="az-round-review">
    {!finalReview && artwork && <details className="az-round-artwork" open={boardOpen} onToggle={event => setBoardOpen(event.currentTarget.open)}>
      <summary><span>轮末上墙 · {artworkName}的作品</span><span className="az-round-confirm-progress">真人确认 {d.playerOrder.filter(id => !d.players[id]?.ai && d.players[id]?.ready).length}/{d.playerOrder.filter(id => !d.players[id]?.ai).length}</span><ChevronDown size={16} aria-hidden="true" /></summary>{artwork}
    </details>}
    {finalReview && artwork}
    <section className="az-round-summary" aria-label="本轮玩家计分">
      <header><h2><Layers3 size={18} aria-hidden="true" />{finalReview ? '末轮计分' : '轮末上墙'}</h2><span>{d.playerOrder.length} 位玩家</span></header>
      <div className="az-round-cards">{d.playerOrder.map(id => {
        const result = d.roundResults[id];
        if (!result) return null;
        const name = playerName(id, d.players);
        return <article className={`az-round-card ${id === data.playerId ? 'az-round-self' : ''}`} key={id} aria-label={`${name}的本轮计分`}>
          <header><PlayerAvatar name={name} avatar={d.players[id]?.avatar} ai={d.players[id]?.ai} size={30} />
            <h3><button type="button" className="az-round-inspect" aria-label={`查看${name}的墙面`} onClick={() => { setBoardOpen(true); onInspectPlayer(id); }}>{name}{id === data.playerId && <small> · 你</small>}</button></h3>
            {!finalReview && <span className={`az-round-ready ${d.players[id]?.ready ? 'az-round-ready-done' : ''}`}>{d.players[id]?.ai ? 'AI' : d.players[id]?.ready ? '已确认' : '待确认'}</span>}
            <div className="az-round-score" data-azul-score-player={id} aria-label={`${result.before} 分变为 ${result.after} 分`}><span>{result.before}</span><ChevronRight size={14} aria-hidden="true" /><strong><MotionNumber value={result.after} identity={id} from={result.before} /><small> 分</small></strong></div>
          </header>
          <dl className="az-round-totals"><div><dt>上墙</dt><dd>+{result.gain}<small> 分</small></dd></div><div><dt>地板</dt><dd className={result.penalty > 0 ? 'az-round-deduction' : ''}>−{result.penalty}<small> 分</small></dd></div>
            <div><dt>本轮实际</dt><dd>{signedScore(result.after - result.before)}<small> 分</small></dd></div>
            {result.bonus.total > 0 && <div><dt>终局奖励</dt><dd>+{result.bonus.total}<small> 分</small></dd></div>}
          </dl>
          {result.after === 0 && result.before + result.gain < result.penalty && <p className="az-round-floor-limit">分数最低为 0 分。</p>}
          {result.moves.length > 0 && <details className="az-round-moves"><summary><span>查看 {result.moves.length} 次上墙</span><ChevronDown size={14} aria-hidden="true" /></summary>
            <table><caption>逐行上墙得分</caption><thead><tr><th scope="col">花纹行</th><th scope="col">连线</th><th scope="col">得分</th></tr></thead><tbody>{result.moves.map(move => <tr key={move.row}><td>{move.row + 1} 行</td><td>横 {move.horizontal} · 纵 {move.vertical}</td><td>+{move.points} 分</td></tr>)}</tbody></table>
          </details>}
        </article>;
      })}</div>
    </section>
  </GameScrollRegion>;
}
