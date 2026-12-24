import { Trophy } from 'lucide-react';
import { GameFinalResult, GameFinalResultActions } from '@/components/GameUI/GameFinalResult';
import { PlayerAvatar } from '../../components/AppShell';
import type { GameSnapshot } from '../../model/session';
import { playerName } from '../../model/session';
export function Results({ data, onExit, onReview, onRematch, enabled, rematchPending }: { data: GameSnapshot; onExit: () => void; onReview: () => void; onRematch: () => void; enabled: boolean; rematchPending: boolean }) {
  const result = data.result; const won = result?.winnerIDs.includes(data.playerId);
  const ids = [...data.roomData.playerOrder].sort((a, b) => (result?.ranks[a] ?? 0) - (result?.ranks[b] ?? 0));
  return <GameFinalResult mobileInset="self" heroClassName="az-result-hero" standingsClassName="az-result-standings" summaryClassName="az-result-summary" actionsClassName="az-result-actions"
    hero={<><Trophy size={38} /><small>A LITTLE COLOUR. A CLEVER MOVE.</small><h1>{won ? result?.winnerIDs.length === 1 ? '这一局，你铺得刚刚好。' : '这份精彩，由你们共享。' : '作品完成，下一局再见。'}</h1><p>第 {result?.rounds} 轮完成整行，所有玩家已完成铺墙与终局计分。</p></>}
    standings={<><h2>工坊最终排名</h2>{ids.map(id => <article key={id} className={id === data.playerId ? 'az-self' : ''}><b>#{result?.ranks[id]}</b><PlayerAvatar name={playerName(id, data.roomData.players)} avatar={data.roomData.players[id]?.avatar} ai={data.roomData.players[id]?.ai} /><span>{playerName(id, data.roomData.players)}{id === data.playerId && ' · 你'}</span><strong>{result?.scores[id]} 分</strong></article>)}</>}
    summary={<><h2>你的终局奖励</h2>{data.roomData.roundResults[data.playerId] && <><p>完整横行：+{data.roomData.roundResults[data.playerId].bonus.rows * 2}</p><p>完整竖列：+{data.roomData.roundResults[data.playerId].bonus.columns * 7}</p><p>同色五砖：+{data.roomData.roundResults[data.playerId].bonus.colors * 10}</p><strong>总分 {result?.scores[data.playerId]}</strong></>}</>}
    actions={<GameFinalResultActions mode="live" share={{ gameType: 'azul', matchID: data.matchID }} onViewBoard={onReview} viewBoardLabel="查看作品墙面" onLeave={onExit} canRestart={data.ownerID === data.playerId} onRestart={onRematch} restartLabel="再来一局" restartPending={rematchPending} restartDisabled={!enabled} />} />;
}
