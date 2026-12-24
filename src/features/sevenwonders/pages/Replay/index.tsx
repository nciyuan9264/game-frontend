import { GameReplayLayout } from '@/components/GameUI/GameReplayLayout';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { SevenWondersReplaySnapshot } from '@/api/generated/game-platform';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameMobileReplayHeading } from '@/components/GameUI/GameMobileTopbar';
import { Feedback } from '@/components/GameUI/Panel';
import { useProgressiveReplay } from '@/hooks/useProgressiveReplay';
import { AppShell } from '../../components/AppShell';
import { SevenWondersLoading } from '../../components/LoadingState';
import { Board } from '../../components/Board';
import { phaseNames } from '../../model/types';
import { playerName } from '../../model/session';
function ReplayContent({gameID}:{gameID:number}) {
 const replay=useProgressiveReplay<SevenWondersReplaySnapshot>(gameID,'sevenwonders');const frame=replay.currentSnapshot;
 return <AppShell inMatch hideHeader title="文明回放" profile={replay.profile}><GameReplayLayout className="sw-replay" controls={frame && (<div className="sw-replay-controls"><ActionButton disabled={replay.selectedIndex===0||replay.pendingIndex!=null} onClick={()=>replay.selectIndex(replay.selectedIndex-1)}><ChevronLeft size={18}/>上一手</ActionButton><input type="range" aria-label="回放进度" min={0} max={Math.max(0,replay.totalSnapshots-1)} value={replay.selectedIndex} onChange={e=>replay.selectIndex(Number(e.target.value))}/><span>{replay.selectedIndex+1} / {replay.totalSnapshots}</span><ActionButton disabled={replay.selectedIndex>=replay.totalSnapshots-1||replay.pendingIndex!=null} onClick={()=>replay.selectIndex(replay.selectedIndex+1)}>下一手<ChevronRight size={18}/></ActionButton></div>)}><GameMobileReplayHeading backTo="/game/sevenwonders/me" backLabel="返回文明档案" kicker="CIVILIZATION REPLAY · 房间号" title={replay.detail?.game.roomID??'文明回放'}/>{replay.initialLoading&&<SevenWondersLoading/>}{replay.initialError&&<Feedback error>{replay.initialError}<ActionButton onClick={replay.retryInitial}>重试</ActionButton></Feedback>}{frame&&<><header><h1>{frame.roomData.age > 0 ? `时代 ${["", "I", "II", "III"][frame.roomData.age]} · ` : ""}{phaseNames[frame.roomData.gameStatus]}</h1><p>服务端只读回放 · 军事 {frame.roomData.military}</p></header><div data-game-replay-stage><Board slots={frame.roomData.board} age={frame.roomData.age}/></div><div className="sw-player-strip">{frame.roomData.playerOrder.map(id=><article key={id}><h3>{playerName(id,frame.roomData.players)}</h3><p>{frame.playersData[id]?.coins} 金币 · {frame.playersData[id]?.score} 分</p></article>)}</div>{replay.progressError&&<Feedback error>{replay.progressError.message}<ActionButton onClick={replay.retryProgress}>重试</ActionButton></Feedback>}</>}</GameReplayLayout></AppShell>;
}
export default function ReplayPage(){const {gameId}=useParams();const id=Number(gameId);return Number.isSafeInteger(id)&&id>0?<ReplayContent gameID={id}/>:<AppShell title="回放链接无效"><Feedback error>文明记录编号无效。<Link to="/game/sevenwonders/me">返回文明档案</Link></Feedback></AppShell>;}
