import { GameReplayFrame, GameReplayControls } from '@/components/GameUI/GameReplay';
import { Link, useParams } from 'react-router-dom';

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
  return <AppShell inMatch hideHeader title="拼城回放" profile={replay.profile}><GameReplayFrame gameType="carcassonne" heading={<GameMobileReplayHeading backTo="/game/carcassonne/me" backLabel="返回牌局档案" kicker="CARCASSONNE REPLAY · 房间号" title={replay.detail?.game.roomID ?? '拼城回放'} />} controls={<GameReplayControls index={replay.selectedIndex} total={replay.totalSnapshots} pending={replay.pendingIndex != null} onSelect={replay.selectIndex} error={replay.progressError?.message} onRetry={replay.retryProgress} loading={replay.backgroundLoading} loaded={replay.loadedCount} />}><div className="cc-replay">
    {replay.initialLoading && <CarcassonneLoading title="正在还原这片风景。" />}{replay.initialError && <Feedback error>{replay.initialError}<ActionButton onClick={replay.retryInitial}>重试</ActionButton></Feedback>}
    {frame && <><p className="cc-replay-info">第 {frame.roomData.turnNumber} 手 · {frame.currentEvent ? playerName(frame.currentEvent.playerID, frame.roomData.players) : '起始地图'} · 只读</p><Board tiles={frame.roomData.board} claims={frame.roomData.claims} order={frame.roomData.playerOrder} />{replay.progressError && <Feedback error>{replay.progressError.message}<ActionButton onClick={replay.retryProgress}>重试</ActionButton></Feedback>}</>}
  </div></GameReplayFrame></AppShell>;
}
export default function ReplayPage() { const { gameId } = useParams(); const id = Number(gameId); return Number.isSafeInteger(id) && id > 0 ? <ReplayContent gameID={id} /> : <AppShell title="回放链接无效"><Feedback error>牌局编号无效。<Link to="/game/carcassonne/me">返回牌局档案</Link></Feedback></AppShell>; }
