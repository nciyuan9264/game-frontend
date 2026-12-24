import { Trophy } from 'lucide-react';
import { GameFinalResult, GameFinalResultActions } from '@/components/GameUI/GameFinalResult';
import { PlayerAvatar } from '../../components/AppShell';
import type { GameSnapshot } from '../../model/session';
import { playerName } from '../../model/session';
export function Results({ data, onExit, onReview, onRematch, enabled, rematchPending }: { data: GameSnapshot; onExit: () => void; onReview: () => void; onRematch: () => void; enabled: boolean; rematchPending: boolean }) {
  const result = data.result; const won = result?.winnerIDs.includes(data.playerId);
  const ids = [...data.roomData.playerOrder].sort((a, b) => (result?.ranks[a] ?? 0) - (result?.ranks[b] ?? 0));
  const bonus = data.roomData.roundResults[data.playerId]?.bonus;
  const finalScore = result?.scores[data.playerId] ?? data.playerData[data.playerId]?.score;
  const rewards = bonus ? [
    { label: '完整横行', detail: `${bonus.rows} 行 × 2 分`, points: bonus.rows * 2 },
    { label: '完整竖列', detail: `${bonus.columns} 列 × 7 分`, points: bonus.columns * 7 },
    { label: '同色五砖', detail: `${bonus.colors} 组 × 10 分`, points: bonus.colors * 10 },
  ] : [];
  return <GameFinalResult mobileInset="self" className="az-results" contentClassName="az-result-content" heroClassName="az-result-hero" standingsClassName="az-result-standings" summaryClassName="az-result-summary" actionsClassName="az-result-actions"
    hero={<><Trophy size={38} /><small>A LITTLE COLOUR. A CLEVER MOVE.</small><h1>{won ? result?.winnerIDs.length === 1 ? '这一局，你铺得刚刚好。' : '这份精彩，由你们共享。' : '作品完成，下一局再见。'}</h1><p>第 {result?.rounds} 轮完成整行，所有玩家已完成铺墙与终局计分。</p></>}
    standings={<><h2>工坊最终排名</h2>{ids.map(id => <article key={id} className={id === data.playerId ? 'az-self' : ''}><b>#{result?.ranks[id]}</b><PlayerAvatar name={playerName(id, data.roomData.players)} avatar={data.roomData.players[id]?.avatar} ai={data.roomData.players[id]?.ai} /><span>{playerName(id, data.roomData.players)}{id === data.playerId && ' · 你'}</span><strong>{result?.scores[id]} 分</strong></article>)}</>}
    summary={<><header className="az-result-summary-heading"><h2>你的终局奖励</h2>{bonus && <span className="az-bonus-total">合计 +{bonus.total} 分</span>}</header>
      {bonus ? <dl className="az-bonus-list">{rewards.map(reward => <div className="az-bonus-row" data-positive={reward.points > 0} key={reward.label}>
        <dt><span>{reward.label}</span><small>{reward.detail}</small></dt><dd>+{reward.points}<small>分</small></dd>
      </div>)}</dl> : <p className="az-bonus-empty">终局奖励明细暂不可用</p>}
      <div className="az-final-score"><span>最终总分</span><strong>{finalScore ?? '—'}<small>分</small></strong></div></>}
    actions={<GameFinalResultActions mode="live" share={{ gameType: 'azul', matchID: data.matchID }} onViewBoard={onReview} viewBoardLabel="查看作品墙面" onLeave={onExit} canRestart={data.ownerID === data.playerId} onRestart={onRematch} restartLabel="再来一局" restartPending={rematchPending} restartDisabled={!enabled} />} />;
}
