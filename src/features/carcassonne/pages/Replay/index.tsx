import { GameReplayLayout } from '@/components/GameUI/GameReplayLayout';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import type { CarcassonneReplaySnapshot } from '@/api/generated/game-platform';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameMobileReplayHeading } from '@/components/GameUI/GameMobileTopbar';
import { Feedback } from '@/components/GameUI/Panel';
import { useProgressiveReplay } from '@/hooks/useProgressiveReplay';
import { AppShell } from '../../components/AppShell';
import { CarcassonneLoading } from '../../components/LoadingState';
import { Board } from '../../components/Board';
import { playerName } from '../../model/session';
function ReplayContent({ gameID }: { gameID: number }) {
  const replay = useProgressiveReplay<CarcassonneReplaySnapshot>(gameID, 'carcassonne'); const frame = replay.currentSnapshot;
  return <AppShell inMatch hideHeader title="拼城回放" profile={replay.profile}><GameReplayLayout className="cc-replay" controls={frame && (<div className="cc-replay-controls"><ActionButton disabled={replay.selectedIndex === 0 || replay.pendingIndex != null} onClick={() => replay.selectIndex(replay.selectedIndex - 1)}><ChevronLeft size={18} />上一手</ActionButton><input type="range" aria-label="回放进度" min={0} max={Math.max(0, replay.totalSnapshots - 1)} value={replay.selectedIndex} onChange={event => replay.selectIndex(Number(event.target.value))} /><span>{replay.selectedIndex + 1} / {replay.totalSnapshots}</span><ActionButton disabled={replay.selectedIndex >= replay.totalSnapshots - 1 || replay.pendingIndex != null} onClick={() => replay.selectIndex(replay.selectedIndex + 1)}>下一手<ChevronRight size={18} /></ActionButton></div>)}><GameMobileReplayHeading backTo="/game/carcassonne/me" backLabel="返回牌局档案" kicker="CARCASSONNE REPLAY · 房间号" title={replay.detail?.game.roomID ?? '拼城回放'} /><header className="cc-play-heading" data-game-desktop-topbar><Link to="/game/carcassonne/me"><ArrowLeft size={19} />返回牌局档案</Link><h1>#{replay.detail?.game.roomID}</h1><span>服务端只读回放</span></header>
    {replay.initialLoading && <CarcassonneLoading title="正在还原这片风景。" />}{replay.initialError && <Feedback error>{replay.initialError}<ActionButton onClick={replay.retryInitial}>重试</ActionButton></Feedback>}
    {frame && <><p className="cc-replay-info">第 {frame.roomData.turnNumber} 手 · {frame.currentEvent ? playerName(frame.currentEvent.playerID, frame.roomData.players) : '起始地图'} · 只读</p><div data-game-replay-stage><Board tiles={frame.roomData.board} claims={frame.roomData.claims} order={frame.roomData.playerOrder} /></div>{replay.progressError && <Feedback error>{replay.progressError.message}<ActionButton onClick={replay.retryProgress}>重试</ActionButton></Feedback>}</>}
  </GameReplayLayout></AppShell>;
}
export default function ReplayPage() { const { gameId } = useParams(); const id = Number(gameId); return Number.isSafeInteger(id) && id > 0 ? <ReplayContent gameID={id} /> : <AppShell title="回放链接无效"><Feedback error>牌局编号无效。<Link to="/game/carcassonne/me">返回牌局档案</Link></Feedback></AppShell>; }
