import { GameReplayFrame, GameReplayControls } from '@/components/GameUI/GameReplay';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Eye, History } from 'lucide-react';
import type { WarChestReplaySnapshot } from '@/api/generated/game-platform';
import { GameMobileReplayHeading } from '@/components/GameUI/GameMobileTopbar';
import { useProgressiveReplay } from '@/hooks/useProgressiveReplay';
import { Shell, Loading, Notice } from '../../components/Shell';
import { playerDisplayLabel } from '@/features/game-core/model/room';
import { replaySource, toBattleGame } from '../../selectors';
import { Battle } from '../Battle';

function ReplayContent({ gameID }: { gameID: number }) {
  const replay = useProgressiveReplay<WarChestReplaySnapshot>(gameID, 'warchest');
  const [, setPreview] = useState(0);
  useEffect(() => {
    if (replay.pendingIndex == null) setPreview(replay.selectedIndex);
  }, [replay.pendingIndex, replay.selectedIndex]);
  const game = useMemo(() => replay.currentSnapshot && replay.viewer
    ? toBattleGame(replaySource(replay.currentSnapshot, replay.viewer))
    : undefined, [replay.currentSnapshot, replay.viewer]);
  const total = replay.totalSnapshots;
  const select = (index: number) => {
    setPreview(index);
    replay.selectIndex(index);
  };

  if (replay.initialLoading) return <Shell title="对局回放" profile={replay.profile}>
    <Loading text="正在还原战场与全知指令。" />
  </Shell>;
  if (replay.initialError || !game) return <Shell title="对局回放" profile={replay.profile}>
    <main className="page"><Notice error>{replay.initialError || '回放快照不可用'}
      <button type="button" className="text-button" onClick={replay.retryInitial}>重试</button></Notice></main>
  </Shell>;

  const event = replay.currentSnapshot?.currentEvent;
  const eventPlayer = event
    ? game.players.find(player => player.playerID === event.playerID)
    : undefined;
  const eventActor = event
    ? eventPlayer
      ? playerDisplayLabel(eventPlayer, event.playerID)
      : event.displayName || `玩家 ${event.playerID}`
    : '';
  return <GameReplayFrame gameType="warchest" heading={<GameMobileReplayHeading
      backTo="/game/warchest/me"
      backLabel="返回战绩"
      kicker="WAR CHEST REPLAY · 房间号"
      title={replay.detail?.game.roomID ?? '对局回放'}
    />} controls={<GameReplayControls index={replay.selectedIndex} total={replay.totalSnapshots} pending={replay.pendingIndex != null} onSelect={select} error={replay.progressError?.message} onRetry={replay.retryProgress} loading={replay.backgroundLoading} loaded={replay.loadedCount} />}><div className="warchest-replay-root"><Battle game={game}
    roomID={replay.detail?.game.roomID ?? ''}
    roomName={replay.detail?.game.roomID ?? '对局回放'}
    interactive={false} revealHands
    mobileHeading={<></>} />

    <section className="warchest-root replay-dock" data-testid="warchest-replay-panel" data-game-replay-auxiliary>
      <header><History size={15} /><strong>{event
        ? `${eventActor} · ${event.cmdType}` : '初始局面'}</strong>
        <span><Eye size={13} />全知视角</span></header>

      {(replay.progressError || replay.backgroundLoading) && <small>
        {replay.progressError ? <button type="button" className="text-button"
          onClick={replay.retryProgress}>回放加载暂停 · 继续加载</button>
          : `后台载入 ${replay.loadedCount} / ${total}`}</small>}
    </section>
  </div></GameReplayFrame>;
}

export default function Replay() {
  const { gameId } = useParams();
  const id = Number(gameId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return <Shell title="对局回放"><main className="page"><Notice error>回放编号无效。
      <Link to="/game/warchest/me">返回我的战绩</Link></Notice></main></Shell>;
  }
  return <ReplayContent key={id} gameID={id} />;
}
