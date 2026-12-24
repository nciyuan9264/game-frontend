import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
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
 return <AppShell inMatch hideHeader title="旅程回放" profile={replay.profile}><div className="tr-replay"><GameMobileReplayHeading backTo="/game/tickettoride/me" backLabel="返回旅程记录" kicker="TICKET TO RIDE REPLAY · 房间号" title={replay.detail?.game.roomID??'旅程回放'}/><header className="tr-play-heading" data-game-desktop-topbar><Link to="/game/tickettoride/me"><ArrowLeft size={19}/>返回旅程记录</Link><h1>#{replay.detail?.game.roomID}</h1><span>服务端公开回放</span></header>{replay.initialLoading&&<TicketToRideLoading title="正在还原这次旅程。"/>}{replay.initialError&&<Feedback error>{replay.initialError}<ActionButton onClick={replay.retryInitial}>重试</ActionButton></Feedback>}{frame&&<><p>第 {frame.roomData.turnNumber} 手 · {frame.roomData.gameStatus==='end'?'旅程结束':'公开铁路图'}</p><div className="tr-replay-board"><Board game={mapGame({roomData:frame.roomData,playerId:frame.roomData.playerOrder[0]})}/></div><nav className="tr-replay-controls"><ActionButton disabled={replay.selectedIndex<=0} onClick={() => replay.selectIndex(replay.selectedIndex - 1)}><ChevronLeft size={16}/>上一步</ActionButton><input aria-label="回放进度" type="range" min={0} max={Math.max(0,replay.snapshots.length-1)} value={replay.selectedIndex} onChange={e=>replay.selectIndex(Number(e.target.value))}/><ActionButton disabled={replay.selectedIndex>=replay.snapshots.length-1} onClick={() => replay.selectIndex(replay.selectedIndex + 1)}>下一步<ChevronRight size={16}/></ActionButton></nav>{frame.result&&<section className="tr-result-summary"><h2>最终成绩</h2>{Object.entries(frame.result.scores).map(([id,score])=><p key={id}>{frame.roomData.players[id]?.displayName} · 第 {frame.result!.ranks[id]} 名 · {score} 分</p>)}</section>}</>}</div></AppShell>;
}
export default function Replay(){const {gameId}=useParams();const id=Number(gameId);return Number.isInteger(id)&&id>0?<ReplayContent gameID={id}/>:<AppShell title="旅程回放"><Feedback error>无效的回放编号</Feedback></AppShell>}
