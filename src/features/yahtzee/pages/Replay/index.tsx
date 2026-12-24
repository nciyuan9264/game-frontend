import { GameReplayLayout } from '@/components/GameUI/GameReplayLayout';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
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
  return <AppShell inMatch hideHeader title="牌局回放" profile={replay.profile}><GameReplayLayout className="yz-replay" controls={frame && (<div className="yz-replay-controls"><ActionButton disabled={replay.selectedIndex === 0 || replay.pendingIndex != null} onClick={() => replay.selectIndex(replay.selectedIndex - 1)}><ChevronLeft size={18} />上一手</ActionButton><input type="range" aria-label="回放进度" min={0} max={Math.max(0, replay.totalSnapshots - 1)} value={replay.selectedIndex} onChange={event => replay.selectIndex(Number(event.target.value))} /><span>{replay.selectedIndex + 1} / {replay.totalSnapshots}</span><ActionButton disabled={replay.selectedIndex >= replay.totalSnapshots - 1 || replay.pendingIndex != null} onClick={() => replay.selectIndex(replay.selectedIndex + 1)}>下一手<ChevronRight size={18} /></ActionButton></div>)}>
    <GameMobileReplayHeading backTo="/game/yahtzee/me" backLabel="返回牌局记录" kicker="YAHTZEE REPLAY · 房间号" title={replay.detail?.game.roomID ?? '牌局回放'} />
    <header className="yz-play-heading" data-game-desktop-topbar><Link to="/game/yahtzee/me"><ArrowLeft size={19} />返回牌局记录</Link><h1>#{replay.detail?.game.roomID}</h1><span>服务端公开回放</span></header>
    {replay.initialLoading && <YahtzeeLoading title="正在还原这份计分卡。" />}{replay.initialError && <Feedback error>{replay.initialError}<ActionButton onClick={replay.retryInitial}>重试</ActionButton></Feedback>}
    {frame && <><p>第 {frame.roomData.turnNumber} 手 · {playerName(frame.roomData.currentPlayer, frame.roomData.players)}</p><Dice dice={frame.roomData.dice} held={frame.roomData.held} settled />

      {replay.progressError && <Feedback error>{replay.progressError.message}<ActionButton onClick={replay.retryProgress}>重试</ActionButton></Feedback>}
      <div className="yz-replay-cards" data-game-replay-stage>{frame.roomData.playerOrder.map(id => <section key={id}><header><h2>{playerName(id, frame.roomData.players)}</h2><strong>{frame.playersData[id].summary.total} 分</strong></header><Scorecard player={frame.playersData[id]} /></section>)}</div>
    </>}
  </GameReplayLayout></AppShell>;
}
export default function ReplayPage() { const { gameId } = useParams(), id = Number(gameId); return Number.isSafeInteger(id) && id > 0 ? <ReplayContent gameID={id} /> : <AppShell title="回放链接无效"><Feedback error>牌局编号无效。<Link to="/game/yahtzee/me">返回牌局记录</Link></Feedback></AppShell>; }
