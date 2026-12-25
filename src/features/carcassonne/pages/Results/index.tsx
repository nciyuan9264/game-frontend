import { Trophy } from 'lucide-react';
import { GameFinalResult, GameFinalResultActions } from '@/components/GameUI/GameFinalResult';
import { GameResultBreakdown } from '@/components/GameUI/GameResultBreakdown';
import { PlayerAvatar } from '../../components/AppShell';
import { ROLE } from '../../model/types';
import type { GameSnapshot } from '../../model/session';
import { playerName } from '../../model/session';
export function Results({ data, onExit, onReview, onRematch, enabled, rematchPending }: { data: GameSnapshot; onExit: () => void; onReview: () => void; onRematch: () => void; enabled: boolean; rematchPending: boolean }) {
  const result = data.result; const won = result?.winnerIDs.includes(data.playerId);
  const ids = [...data.roomData.playerOrder].sort((a, b) => (result?.ranks[a] ?? 0) - (result?.ranks[b] ?? 0));
  return <GameFinalResult mobileInset="self" desktopLayout="columns" heroClassName="cc-result-hero" standingsClassName="cc-result-standings" summaryClassName="cc-result-summary" actionsClassName="cc-result-actions"
    hero={<><Trophy size={34} /><small>ONE TILE. A NEW WORLD.</small><h1>{won ? result?.winnerIDs.length === 1 ? '这一局，你拼出了好风景。' : '这份精彩，由你们共享。' : '风景完成，下一局再见。'}</h1><p>牌堆已耗尽，未完成区域与农田已完成终局计分。</p></>}
    standings={<><h2>建筑师最终排名</h2>{ids.map(id => <article key={id} className={id === data.playerId ? 'cc-self' : ''}><b>#{result?.ranks[id]}</b><PlayerAvatar name={playerName(id, data.roomData.players)} avatar={data.roomData.players[id]?.avatar} ai={data.roomData.players[id]?.ai} /><span>{playerName(id, data.roomData.players)}{id === data.playerId && ' · 你'}</span><strong>{result?.scores[id]} 分</strong></article>)}</>}
    summary={<GameResultBreakdown title="你的分数，都有来处。" total={result?.scores[data.playerId] ?? 0} items={Object.entries(data.playerData[data.playerId]?.breakdown ?? {}).map(([kind, value]) => ({ id: kind, label: ROLE[kind]?.place ?? "其他区域", value }))} />}
    actions={<GameFinalResultActions mode="live" share={{ gameType: 'carcassonne', matchID: data.matchID }} onViewBoard={onReview} viewBoardLabel="查看拼城地图" onLeave={onExit} canRestart={data.ownerID === data.playerId} onRestart={onRematch} restartLabel="再来一局" restartPending={rematchPending} restartDisabled={!enabled} />} />;
}
