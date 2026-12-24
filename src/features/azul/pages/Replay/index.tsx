import { GameReplayLayout } from '@/components/GameUI/GameReplayLayout';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import type { AzulReplaySnapshot } from '@/api/generated/game-platform';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameMobileReplayHeading } from '@/components/GameUI/GameMobileTopbar';
import { GameSelect } from '@/components/GameUI/GameSelect';
import { Feedback } from '@/components/GameUI/Panel';
import { useProgressiveReplay } from '@/hooks/useProgressiveReplay';
import { AppShell } from '../../components/AppShell';
import { AzulLoading } from '../../components/LoadingState';
import { PlayerBoard } from '../../components/PlayerBoard';
import { FactoryOffer } from '../../components/FactoryOffer';
import { playerName } from '../../model/session';

const phaseNames: Record<string, string> = { waiting: "等待入场", drafting: "选择花砖", round_result: "轮末上墙", end: "已结束" };

function ReplayContent({ gameID }: { gameID: number }) {
  const replay = useProgressiveReplay<AzulReplaySnapshot>(gameID, 'azul'); const [player, setPlayer] = useState(''); const frame = replay.currentSnapshot;
  const order = frame?.roomData.playerOrder ?? []; const id = order.includes(player) ? player : order[0] ?? '';
  return <AppShell inMatch hideHeader title="作品回放" profile={replay.profile}><GameReplayLayout className="az-replay" controls={frame && (<div className="az-replay-controls"><ActionButton disabled={replay.selectedIndex === 0 || replay.pendingIndex != null} onClick={() => replay.selectIndex(replay.selectedIndex - 1)}><ChevronLeft size={18} />上一手</ActionButton><input type="range" aria-label="回放进度" min={0} max={Math.max(0, replay.totalSnapshots - 1)} value={replay.selectedIndex} onChange={event => replay.selectIndex(Number(event.target.value))} /><span>{replay.selectedIndex + 1} / {replay.totalSnapshots}</span><ActionButton disabled={replay.selectedIndex >= replay.totalSnapshots - 1 || replay.pendingIndex != null} onClick={() => replay.selectIndex(replay.selectedIndex + 1)}>下一手<ChevronRight size={18} /></ActionButton></div>)}><GameMobileReplayHeading backTo="/game/azul/me" backLabel="返回作品档案" kicker="AZULEJO REPLAY · 房间号" title={replay.detail?.game.roomID ?? '作品回放'} /><header className="az-play-heading" data-game-desktop-topbar><Link to="/game/azul/me"><ArrowLeft size={19} />返回作品档案</Link><h1>#{replay.detail?.game.roomID}</h1><span>只读回放</span></header>
    {replay.initialLoading && <AzulLoading title="正在还原这份作品。" />}{replay.initialError && <Feedback error>{replay.initialError}<ActionButton onClick={replay.retryInitial}>重试</ActionButton></Feedback>}
    {frame && <><div className="az-replay-info"><span>第 {frame.roomData.round} 轮 · {phaseNames[frame.roomData.gameStatus] ?? '作品回放'}</span><div className="az-replay-player-picker"><span>查看工匠</span><GameSelect value={id} options={order.map(value => ({ value, label: playerName(value, frame.roomData.players) }))} onChange={setPlayer} label="查看工匠" align="end" /></div></div><div className="az-replay-grid" data-game-replay-stage>{(frame.roomData.factories.some(factory => factory.length > 0) || frame.roomData.center.length > 0) && <FactoryOffer factories={frame.roomData.factories} center={frame.roomData.center} firstAvailable={frame.roomData.firstAvailable} enabled={false} mobile={false} onPick={() => undefined} onInspect={() => undefined} />}{frame.playersData[id] && <PlayerBoard board={frame.playersData[id]} name={playerName(id, frame.roomData.players)} moves={frame.roomData.roundResults[id]?.moves} labels />}</div>
      {replay.progressError && <Feedback error>{replay.progressError.message}<ActionButton onClick={replay.retryProgress}>重试</ActionButton></Feedback>}</>}
  </GameReplayLayout></AppShell>;
}
export default function ReplayPage() { const { gameId } = useParams(); const id = Number(gameId); return Number.isSafeInteger(id) && id > 0 ? <ReplayContent gameID={id} /> : <AppShell title="回放链接无效"><Feedback error>作品编号无效。<Link to="/game/azul/me">返回作品档案</Link></Feedback></AppShell>; }
