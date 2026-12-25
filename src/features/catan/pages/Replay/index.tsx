import { GameReplayFrame, GameReplayControls } from '@/components/GameUI/GameReplay';
import { Link, useParams } from 'react-router-dom';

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
  return <AppShell inMatch hideHeader title="远征回放" profile={replay.profile}><GameReplayFrame gameType="catan" heading={<GameMobileReplayHeading backTo="/game/catan/me" backLabel="返回远征日志" kicker="CATAN REPLAY · 房间号" title={replay.detail?.game.roomID ?? '远征回放'} />} controls={<GameReplayControls index={replay.selectedIndex} total={replay.totalSnapshots} pending={replay.pendingIndex != null} onSelect={replay.selectIndex} error={replay.progressError?.message} onRetry={replay.retryProgress} loading={replay.backgroundLoading} loaded={replay.loadedCount} />}><div className="ct-replay">
    {replay.initialLoading && <CatanLoading title="正在还原这次远征。" />}{replay.initialError && <Feedback error>{replay.initialError}<ActionButton onClick={replay.retryInitial}>重试</ActionButton></Feedback>}
    {frame && <><p>第 {frame.roomData.round} 轮 · {phases[frame.roomData.gameStatus]} · 当前行动者：{playerName(frame.roomData.currentPlayer, frame.roomData.players)}</p><div className="ct-replay-board"><Board board={frame.roomData.board} robber={frame.roomData.robber} players={[...frame.roomData.playerOrder].sort((a, b) => (frame.roomData.players[a]?.seatIndex ?? 0) - (frame.roomData.players[b]?.seatIndex ?? 0))} /></div>{replay.progressError && <Feedback error>{replay.progressError.message}<ActionButton onClick={replay.retryProgress}>重试</ActionButton></Feedback>}{frame.result && <section className="ct-result-standings"><h2>最终结果</h2>{frame.roomData.playerOrder.map(id => <article key={id}><b>#{frame.result?.ranks[id]}</b><span>{playerName(id, frame.roomData.players)}</span><strong>{frame.result?.scores[id]} 分</strong></article>)}</section>}</>}
  </div></GameReplayFrame></AppShell>;
}
export default function ReplayPage() { const { gameId } = useParams(), id = Number(gameId); return Number.isSafeInteger(id) && id > 0 ? <ReplayContent gameID={id} /> : <AppShell title="回放链接无效"><Feedback error>远征编号无效。<Link to="/game/catan/me">返回远征日志</Link></Feedback></AppShell>; }
