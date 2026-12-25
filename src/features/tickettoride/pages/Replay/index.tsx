import { GameReplayFrame, GameReplayControls } from '@/components/GameUI/GameReplay';
import { useParams } from 'react-router-dom';

import type { TicketToRideReplaySnapshot } from '@/api/generated/game-platform';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameMobileReplayHeading } from '@/components/GameUI/GameMobileTopbar';
import { Feedback } from '@/components/GameUI/Panel';
import { useProgressiveReplay } from '@/hooks/useProgressiveReplay';
import { AppShell } from '../../components/AppShell';
import { Board } from '../../components/Board';
import { TicketToRideLoading } from '../../components/LoadingState';
import { mapGame } from '../Play';
function ReplayContent({ gameID }: {gameID:number}) {
 const replay=useProgressiveReplay<TicketToRideReplaySnapshot>(gameID,'tickettoride'),frame=replay.currentSnapshot;
 return <AppShell inMatch hideHeader title="旅程回放" profile={replay.profile}><GameReplayFrame variant="map" gameType="tickettoride" heading={<GameMobileReplayHeading backTo="/game/tickettoride/me" backLabel="返回旅程记录" kicker="TICKET TO RIDE REPLAY · 房间号" title={replay.detail?.game.roomID??'旅程回放'}/>} controls={<GameReplayControls index={replay.selectedIndex} total={replay.totalSnapshots} pending={replay.pendingIndex != null} onSelect={replay.selectIndex} error={replay.progressError?.message} onRetry={replay.retryProgress} loading={replay.backgroundLoading} loaded={replay.loadedCount} />}><div className="tr-replay">{replay.initialLoading&&<TicketToRideLoading title="正在还原这次旅程。"/>}{replay.initialError&&<Feedback error>{replay.initialError}<ActionButton onClick={replay.retryInitial}>重试</ActionButton></Feedback>}{frame&&<><p>第 {frame.roomData.turnNumber} 手 · {frame.roomData.gameStatus==='end'?'旅程结束':'公开铁路图'}</p><div className="tr-replay-board" data-game-replay-stage><Board game={mapGame({roomData:frame.roomData,playerId:frame.roomData.playerOrder[0]})}/></div>{frame.result&&<section className="tr-result-summary"><h2>最终成绩</h2>{Object.entries(frame.result.scores).map(([id,score])=><p key={id}>{frame.roomData.players[id]?.displayName} · 第 {frame.result!.ranks[id]} 名 · {score} 分</p>)}</section>}</>}</div></GameReplayFrame></AppShell>;
}
export default function Replay(){const {gameId}=useParams();const id=Number(gameId);return Number.isInteger(id)&&id>0?<ReplayContent gameID={id}/>:<AppShell title="旅程回放"><Feedback error>无效的回放编号</Feedback></AppShell>}
