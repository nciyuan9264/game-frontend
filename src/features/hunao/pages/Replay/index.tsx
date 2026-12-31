import { useParams } from 'react-router-dom';
import type { HunaoReplaySnapshot } from '@/api/generated/game-platform';
import { GameReplayFrame, GameReplayControls } from '@/components/GameUI/GameReplay';
import { GameMobileReplayHeading } from '@/components/GameUI/GameMobileTopbar';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { useProgressiveReplay } from '@/hooks/useProgressiveReplay';
import { Shell, Loading } from '../../components/Shell';
import { Track } from '../../components/Track';
import { playerName } from '../../model/session';
import { AthletePortrait } from '../../components/Artwork';
import { athlete } from '../../model/catalog';
const labels: Record<string, string> = { waiting: '同步参赛信息', draft: '招募队伍', lineup: '秘密选人', race: '竞速比赛', 'race-result': '本场结算', end: '最终结算' };
function Replay({ id }: { id: number }) {
  const replay = useProgressiveReplay<HunaoReplaySnapshot>(id, 'hunao'), frame = replay.currentSnapshot;
  return <Shell title="赛事回放" inMatch profile={replay.profile}><GameReplayFrame gameType="hunao" heading={<GameMobileReplayHeading backTo="/game/hunao/me" backLabel="返回赛事记录" title={replay.detail?.game.roomID ?? '赛事回放'} kicker="MAGICAL ATHLETE REPLAY" />} controls={<GameReplayControls index={replay.selectedIndex} total={replay.totalSnapshots} pending={replay.pendingIndex != null} onSelect={replay.selectIndex} error={replay.progressError?.message} onRetry={replay.retryProgress} loading={replay.backgroundLoading} loaded={replay.loadedCount} />}>
    {replay.initialLoading && <Loading />}{replay.initialError && <p role="alert">{replay.initialError}<ActionButton onClick={replay.retryInitial}>重试</ActionButton></p>}
    {frame && <div className="hn-replay"><p>第 {frame.roomData.lap + 1} / 4 场 · {labels[frame.roomData.gameStatus]} · 只读回放</p>{frame.roomData.race && <Track race={frame.roomData.race} />}{frame.roomData.gameStatus === 'draft' && <div className="hn-card-grid">{frame.roomData.pool.map(id => <article className="hn-athlete-card hn-replay-card" key={id}><AthletePortrait id={id} size={64} /><strong>{athlete(id)?.name}</strong><p>{athlete(id)?.ability}</p></article>)}</div>}{frame.roomData.gameStatus === 'lineup' && <p>{frame.roomData.playerOrder.filter(id => frame.playersData[id].locked).length} / {frame.roomData.playerOrder.length} 人已锁定，尚未揭晓选手。</p>}<ul>{frame.roomData.playerOrder.map(player => <li key={player}>{playerName(player, frame.roomData.players)} · {frame.playersData[player].score} 分{frame.result && ` · 第 ${frame.result.ranks[player]} 名`}</li>)}</ul>{frame.roomData.activityLog.length > 0 && <ol className="hn-event-list">{frame.roomData.activityLog.map(event => <li key={event.serial}><b>{event.title}</b><p>{event.text}</p></li>)}</ol>}</div>}
  </GameReplayFrame></Shell>;
}
export default function ReplayPage() { const { gameId } = useParams(), id = Number(gameId); return Number.isSafeInteger(id) && id > 0 ? <Replay id={id} /> : <Shell title="回放链接无效"><p role="alert">赛事编号无效，请从个人页重新进入。</p></Shell>; }
