import { GameReplayLayout } from '@/components/GameUI/GameReplayLayout';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import type { CatanReplaySnapshot } from '@/api/generated/game-platform';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameMobileReplayHeading } from '@/components/GameUI/GameMobileTopbar';
import { Feedback } from '@/components/GameUI/Panel';
import { useProgressiveReplay } from '@/hooks/useProgressiveReplay';
import { AppShell } from '../../components/AppShell';
import { Board } from '../../components/Board';
import { CatanLoading } from '../../components/LoadingState';
import { phases } from '../../model/types';
import { playerName } from '../../model/session';
function ReplayContent({ gameID }: { gameID: number }) {
  const replay = useProgressiveReplay<CatanReplaySnapshot>(gameID, 'catan'), frame = replay.currentSnapshot;
  return <AppShell inMatch hideHeader title="远征回放" profile={replay.profile}><GameReplayLayout className="ct-replay" controls={frame && (<div className="ct-replay-controls"><ActionButton disabled={replay.selectedIndex === 0 || replay.pendingIndex != null} onClick={() => replay.selectIndex(replay.selectedIndex - 1)}><ChevronLeft size={18} />上一手</ActionButton><input type="range" aria-label="回放进度" min={0} max={Math.max(0, replay.totalSnapshots - 1)} value={replay.selectedIndex} onChange={event => replay.selectIndex(Number(event.target.value))} /><span>{replay.selectedIndex + 1} / {replay.totalSnapshots}</span><ActionButton disabled={replay.selectedIndex >= replay.totalSnapshots - 1 || replay.pendingIndex != null} onClick={() => replay.selectIndex(replay.selectedIndex + 1)}>下一手<ChevronRight size={18} /></ActionButton></div>)}><GameMobileReplayHeading backTo="/game/catan/me" backLabel="返回远征日志" kicker="CATAN REPLAY · 房间号" title={replay.detail?.game.roomID ?? '远征回放'} /><header className="ct-play-heading" data-game-desktop-topbar><Link to="/game/catan/me"><ArrowLeft size={19} />返回远征日志</Link><h1>#{replay.detail?.game.roomID}</h1><span>服务端公开回放</span></header>
    {replay.initialLoading && <CatanLoading title="正在还原这次远征。" />}{replay.initialError && <Feedback error>{replay.initialError}<ActionButton onClick={replay.retryInitial}>重试</ActionButton></Feedback>}
    {frame && <><p>第 {frame.roomData.round} 轮 · {phases[frame.roomData.gameStatus]} · 当前行动者：{playerName(frame.roomData.currentPlayer, frame.roomData.players)}</p><div className="ct-replay-board" data-game-replay-stage><Board board={frame.roomData.board} robber={frame.roomData.robber} players={[...frame.roomData.playerOrder].sort((a, b) => (frame.roomData.players[a]?.seatIndex ?? 0) - (frame.roomData.players[b]?.seatIndex ?? 0))} /></div>{replay.progressError && <Feedback error>{replay.progressError.message}<ActionButton onClick={replay.retryProgress}>重试</ActionButton></Feedback>}{frame.result && <section className="ct-result-standings"><h2>最终结果</h2>{frame.roomData.playerOrder.map(id => <article key={id}><b>#{frame.result?.ranks[id]}</b><span>{playerName(id, frame.roomData.players)}</span><strong>{frame.result?.scores[id]} 分</strong></article>)}</section>}</>}
  </GameReplayLayout></AppShell>;
}
export default function ReplayPage() { const { gameId } = useParams(), id = Number(gameId); return Number.isSafeInteger(id) && id > 0 ? <ReplayContent gameID={id} /> : <AppShell title="回放链接无效"><Feedback error>远征编号无效。<Link to="/game/catan/me">返回远征日志</Link></Feedback></AppShell>; }
