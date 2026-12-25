import { GameReplayFrame, GameReplayControls } from '@/components/GameUI/GameReplay';
import { Link, useParams } from 'react-router-dom';

import type { YahtzeeReplaySnapshot } from '@/api/generated/game-platform';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameMobileReplayHeading } from '@/components/GameUI/GameMobileTopbar';
import { Feedback } from '@/components/GameUI/Panel';
import { useProgressiveReplay } from '@/hooks/useProgressiveReplay';
import { AppShell } from '../../components/AppShell';
import { Dice } from '../../components/Dice';
import { Scorecard } from '../../components/Scorecard';
import { YahtzeeLoading } from '../../components/LoadingState';
import { playerName } from '../../model/session';
function ReplayContent({ gameID }: { gameID: number }) {
  const replay = useProgressiveReplay<YahtzeeReplaySnapshot>(gameID, 'yahtzee'), frame = replay.currentSnapshot;
  return <AppShell inMatch hideHeader title="牌局回放" profile={replay.profile}><GameReplayFrame gameType="yahtzee" heading={<GameMobileReplayHeading backTo="/game/yahtzee/me" backLabel="返回牌局记录" kicker="YAHTZEE REPLAY · 房间号" title={replay.detail?.game.roomID ?? '牌局回放'} />} controls={<GameReplayControls index={replay.selectedIndex} total={replay.totalSnapshots} pending={replay.pendingIndex != null} onSelect={replay.selectIndex} error={replay.progressError?.message} onRetry={replay.retryProgress} loading={replay.backgroundLoading} loaded={replay.loadedCount} />}><div className="yz-replay">


    {replay.initialLoading && <YahtzeeLoading title="正在还原这份计分卡。" />}{replay.initialError && <Feedback error>{replay.initialError}<ActionButton onClick={replay.retryInitial}>重试</ActionButton></Feedback>}
    {frame && <><p>第 {frame.roomData.turnNumber} 手 · {playerName(frame.roomData.currentPlayer, frame.roomData.players)}</p><Dice dice={frame.roomData.dice} held={frame.roomData.held} settled />

      {replay.progressError && <Feedback error>{replay.progressError.message}<ActionButton onClick={replay.retryProgress}>重试</ActionButton></Feedback>}
      <div className="yz-replay-cards">{frame.roomData.playerOrder.map(id => <section key={id}><header><h2>{playerName(id, frame.roomData.players)}</h2><strong>{frame.playersData[id].summary.total} 分</strong></header><Scorecard player={frame.playersData[id]} /></section>)}</div>
    </>}
  </div></GameReplayFrame></AppShell>;
}
export default function ReplayPage() { const { gameId } = useParams(), id = Number(gameId); return Number.isSafeInteger(id) && id > 0 ? <ReplayContent gameID={id} /> : <AppShell title="回放链接无效"><Feedback error>牌局编号无效。<Link to="/game/yahtzee/me">返回牌局记录</Link></Feedback></AppShell>; }
