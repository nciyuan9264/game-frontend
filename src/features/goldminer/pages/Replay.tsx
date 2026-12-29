import { useParams, Link } from 'react-router-dom';
import type { GoldMinerReplaySnapshot } from '@/api/generated/game-platform';
import { useProgressiveReplay } from '@/hooks/useProgressiveReplay';
import { GameReplayFrame, GameReplayControls } from '@/components/GameUI/GameReplay';
import { GameMobileReplayHeading } from '@/components/GameUI/GameMobileTopbar';
import { Feedback } from '@/components/GameUI/Panel';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { Shell, Loading } from '../components/Shell';
import { Board } from '../components/Board';
function Replay({ id }: {
    id: number;
}) { const replay = useProgressiveReplay<GoldMinerReplaySnapshot>(id, 'goldminer'), frame = replay.currentSnapshot; return <Shell title="采矿回放" inMatch hideHeader profile={replay.profile}><GameReplayFrame gameType="goldminer" heading={<GameMobileReplayHeading backTo="/game/goldminer/me" backLabel="返回采矿记录" kicker="GOLD MINER REPLAY" title={replay.detail?.game.roomID ?? '采矿回放'}/>} controls={<GameReplayControls index={replay.selectedIndex} total={replay.totalSnapshots} pending={replay.pendingIndex != null} onSelect={replay.selectIndex} error={replay.progressError?.message} onRetry={replay.retryProgress} loading={replay.backgroundLoading} loaded={replay.loadedCount}/>}><div className="gm-replay-stage">{replay.initialLoading && <Loading />}{replay.initialError && <Feedback error>{replay.initialError}<ActionButton onClick={replay.retryInitial}>重试</ActionButton></Feedback>}{frame && <><p>第{frame.roomData.round}回合 · {frame.roomData.roundName} · 目标 ${frame.roomData.target}</p><Board data={frame.roomData} self={frame.roomData.playerOrder[0]} readonly/></>}</div></GameReplayFrame></Shell>; }
export default function ReplayPage() { const { gameId } = useParams(), id = Number(gameId); return Number.isSafeInteger(id) && id > 0 ? <Replay id={id}/> : <Shell title="回放链接无效"><Link to="/game/goldminer/me">返回采矿记录</Link></Shell>; }
