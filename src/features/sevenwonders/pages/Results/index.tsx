import { Trophy } from 'lucide-react';
import { GameFinalResult, GameFinalResultActions, GameFinalResultHero, GameFinalResultStandings } from '@/components/GameUI/GameFinalResult';
import { GameResultBreakdown } from '@/components/GameUI/GameResultBreakdown';
import { PlayerAvatar } from '../../components/AppShell';
import type { GameSnapshot } from '../../model/session';
import { playerName } from '../../model/session';
export function Results({ data, onExit, onReview, onRematch, enabled, rematchPending }: { data: GameSnapshot; onExit: () => void; onReview: () => void; onRematch: () => void; enabled: boolean; rematchPending: boolean }) {
 const result=data.result; const won=result?.winnerIDs.includes(data.playerId); const reasons: Record<string,string> = { military:'军事霸权',science:'科技霸权',civil:'文明胜利' };const b=data.playerData[data.playerId]?.breakdown;
 return <GameFinalResult presentation="standard" mobileInset="self" desktopLayout="columns" heroClassName="sw-result-hero" standingsClassName="sw-result-standings" summaryClassName="sw-result-summary" actionsClassName="sw-result-actions" hero={<GameFinalResultHero mark={<Trophy size={38} />} kicker="TWO CITIES. ONE CIVILIZATION."
   title={won ? result?.winnerIDs.length===2 ? '两座文明，共享时代。' : '你的文明，迎来胜利。' : '时代落幕，下一局再启程。'}
   description={<>{reasons[result?.reason ?? 'civil']} · {result?.reason==='military' ? '冲突标记抵达对方首都。' : result?.reason==='science' ? '集齐六种不同的科技符号。' : '第三时代结束，比较文明总分与蓝色建筑得分。'}</>} />}
  standings={<GameFinalResultStandings title="文明最终排名" players={[...data.roomData.playerOrder]
   .sort((a,b)=>(result?.ranks[a]??2)-(result?.ranks[b]??2)).map(id=>({id,rank:result?.ranks[id]??2,
    name:playerName(id,data.roomData.players),self:id===data.playerId,value:result?.scores[id]??0,unit:'分',
    avatar:<PlayerAvatar name={playerName(id,data.roomData.players)} avatar={data.roomData.players[id]?.avatar} ai={data.roomData.players[id]?.ai} size={36} />}))} />} summary={<GameResultBreakdown title="你的文明分项" total={b?.total ?? result?.scores[data.playerId] ?? 0} items={[{ id: "buildings", label: "建筑", value: b?.buildings ?? 0 }, { id: "wonders", label: "奇迹", value: b?.wonders ?? 0 }, { id: "guilds", label: "行会", value: b?.guilds ?? 0 }, { id: "progress", label: "进步标记", value: b?.progress ?? 0 }, { id: "military", label: "军事", value: b?.military ?? 0 }, { id: "coins", label: "金币", value: b?.coins ?? 0 }]} />} actions={<GameFinalResultActions mode="live" share={{gameType:'sevenwonders',matchID:data.matchID}} onViewBoard={onReview} viewBoardLabel="查看文明牌桌" onLeave={onExit} canRestart={data.ownerID===data.playerId} onRestart={onRematch} restartLabel="再来一局" restartPending={rematchPending} restartDisabled={!enabled} />} />;
}
