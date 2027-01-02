import { Link, useParams } from 'react-router-dom';
import type { CascadiaReplaySnapshot } from '@/api/generated/game-platform';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameReplayControls, GameReplayFrame } from '@/components/GameUI/GameReplay';
import { GameMobileReplayHeading } from '@/components/GameUI/GameMobileTopbar';
import { GameResourceState } from '@/components/GameUI/GameResourceState';
import { useProgressiveReplay } from '@/hooks/useProgressiveReplay';
import { AppShell, Loading } from '../components/Shell';
import { Board } from '../components/Board';
import { playerName } from '../model/session';
function Replay({ id }: { id: number }) {
  const replay = useProgressiveReplay<CascadiaReplaySnapshot>(id, 'cascadia'); const frame = replay.currentSnapshot;
  const player = frame?.currentEvent?.playerID || frame?.roomData.playerOrder[0] || '';
  return <AppShell title="旅程回放" profile={replay.profile} inMatch hideHeader><GameReplayFrame gameType="cascadia" variant="map" heading={<GameMobileReplayHeading backTo="/game/cascadia/me" backLabel="返回旅程手记" kicker="CASCADIA REPLAY" title={replay.detail?.game.roomID ?? '山野回放'} />} controls={<GameReplayControls index={replay.selectedIndex} total={replay.totalSnapshots} pending={replay.pendingIndex != null} onSelect={replay.selectIndex} error={replay.progressError?.message} onRetry={replay.retryProgress} loading={replay.backgroundLoading} loaded={replay.loadedCount} />}>
    {replay.initialLoading && <Loading title="正在还原这片山野。" />}{replay.initialError && <GameResourceState kind="error" title="旅程回放暂时无法加载。" actionLabel="重试" onAction={replay.retryInitial} />}
    {frame && <div className="cascadia-replay"><p>第 {frame.roomData.turnNumber} 手 · {playerName(player, frame.roomData.players)} · {frame.playersData[player]?.score.total ?? 0} 分 · 只读</p><div className="cascadia-map" data-game-replay-stage><Board label={`${playerName(player, frame.roomData.players)}的山野`} board={frame.playersData[player]?.board ?? []} readOnly /></div>{replay.progressError && <ActionButton onClick={replay.retryProgress}>重试后续记录</ActionButton>}</div>}
  </GameReplayFrame></AppShell>;
}
export default function ReplayPage() { const { gameId } = useParams(); const id = Number(gameId); return Number.isSafeInteger(id) && id > 0 ? <Replay id={id} /> : <AppShell title="回放链接无效"><Link to="/game/cascadia/me">返回旅程手记</Link></AppShell>; }
