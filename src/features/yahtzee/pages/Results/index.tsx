import { Trophy } from 'lucide-react';
import { GameFinalResult, GameFinalResultActions } from '@/components/GameUI/GameFinalResult';
import { GameResultBreakdown } from '@/components/GameUI/GameResultBreakdown';
import { PlayerAvatar } from '../../components/AppShell';
import { playerName, type GameSnapshot } from '../../model/session';
export function Results({ data, onExit, onReview, onRematch, enabled, rematchPending }: { data: GameSnapshot; onExit: () => void; onReview: () => void; onRematch: () => void; enabled: boolean; rematchPending: boolean }) {
  const result = data.result!, won = result.winnerIDs.includes(data.playerId), score = result.breakdown[data.playerId];
  const ids = [...data.roomData.playerOrder].sort((a, b) => result.ranks[a] - result.ranks[b]);
  return <GameFinalResult mobileInset="self" desktopLayout="columns" heroClassName="yz-result-hero" standingsClassName="yz-result-standings" summaryClassName="yz-result-summary" actionsClassName="yz-result-actions"
    hero={<><Trophy size={38} /><small>ROLL. KEEP. MAKE IT COUNT.</small><h1>{won ? '好运落定，好分入账。' : '十三个决定，留下这一局。'}</h1><p>{data.roomData.playerOrder.length === 1 ? '单人挑战已完成。' : result.winnerIDs.map(id => playerName(id, data.roomData.players)).join('、') + (result.winnerIDs.length > 1 ? '并列获胜。' : '赢得本局。')}</p></>}
    standings={<><h2>本局最终排名</h2>{ids.map(id => <article key={id} className={id === data.playerId ? 'yz-self' : ''}><b>#{result.ranks[id]}</b><PlayerAvatar name={playerName(id, data.roomData.players)} avatar={data.roomData.players[id]?.avatar} ai={data.roomData.players[id]?.ai} /><span>{playerName(id, data.roomData.players)}{id === data.playerId && ' · 你'}</span><strong>{result.breakdown[id].total} 分</strong></article>)}</>}
    summary={<GameResultBreakdown total={score.total} items={[
      { id: "upper", label: "点数区", value: score.upper },
      { id: "upper-bonus", label: "点数区奖励", value: score.upperBonus },
      { id: "lower", label: "组合区", value: score.lower },
      { id: "yahtzee-bonus", label: "额外五同奖励", value: score.yahtzeeBonus },
    ]} />}
    actions={<GameFinalResultActions mode="live" share={{ gameType: 'yahtzee', matchID: data.matchID }} onViewBoard={onReview} viewBoardLabel="回顾完整计分卡" onLeave={onExit} canRestart={data.ownerID === data.playerId} onRestart={onRematch} restartLabel="再来一局" restartPending={rematchPending} restartDisabled={!enabled} />} />;
}
