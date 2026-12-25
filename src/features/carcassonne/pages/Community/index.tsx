import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Layers3, Users } from 'lucide-react';
import { GameGuidePage, GameProfilePage, GameRankingsPage } from '@/components/GameUI/GamePublicPages';
import { ActionButton } from '@/components/GameUI/ActionButton';

import { Feedback } from '@/components/GameUI/Panel';
import { getProfile, hasAdminRole } from '@/features/game-core/api/auth';
import { useGameHistory } from '@/features/game-core/hooks/useGameHistory';
import { useGameLeaderboard } from '@/features/game-core/hooks/useGameLeaderboard';
import { useGameLogout } from '@/features/game-core/hooks/useGameLogout';
import { useGameStats } from '@/features/game-core/hooks/useGameStats';
import { useGuideSteps } from '@/features/game-core/hooks/useGuideSteps';
import { useInfiniteLoad } from '@/features/game-core/hooks/useInfiniteLoad';
import { useMobileViewport } from '@/features/game-core/hooks/useMobileViewport';
import type { RankLeaderboardEntry } from '@/features/game-core/model/history';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { AppShell, PlayerAvatar } from '../../components/AppShell';
import { explorer, TileArt } from '../../components/Artwork';
import { CarcassonneLoading } from '../../components/LoadingState';

const isRankEntry = (entry: RankLeaderboardEntry | { totalGames: number }): entry is RankLeaderboardEntry => 'avgRank' in entry;
export function Rankings() {
   const profile = useAsyncResource(getProfile); const [mode, setMode] = useState<'rank' | 'games'>('rank'); const sentinel = useRef<HTMLDivElement>(null);
  const leaderboard = useGameLeaderboard<RankLeaderboardEntry>({ gameType: 'carcassonne', pageSize: 20, sort: mode === 'rank' ? 'metric' : 'totalGames', isEntry: isRankEntry });
  useInfiniteLoad(sentinel, leaderboard.hasMore && !leaderboard.loading && !leaderboard.error, leaderboard.loadMore);
  const state = leaderboard.error ? <Feedback error>拼城榜单暂时无法加载。<ActionButton onClick={leaderboard.retry}>重试</ActionButton></Feedback> : leaderboard.loading && !leaderboard.entries.length ? <CarcassonneLoading title="正在整理拼城榜单。" /> : undefined;
  const modes = [{ value: 'rank' as const, label: '平均名次' }, { value: 'games' as const, label: '完成场次' }];
  return <AppShell title="建筑师排行" profile={profile.data}>{<GameRankingsPage eyebrow="CARCASSONNE LEADERBOARD" title="每一块，都连成风景。" description="以平均名次衡量稳定发挥，越低越好。" modes={modes} mode={mode} onModeChange={setMode} entries={leaderboard.entries.map(entry => ({ id: String(entry.userID), displayName: entry.displayName, avatar: entry.avatar, totalGames: entry.totalGames, metric: entry.avgRank.toFixed(2), metricLabel: '平均名次' }))} currentUserID={String(profile.data?.id ?? '')} renderAvatar={entry => <PlayerAvatar name={entry.displayName} avatar={entry.avatar} size={29} />} state={state} footer={<div ref={sentinel} />} />}</AppShell>;
}
const guideSteps = [
  { tab: '拼接', eyebrow: '01 / BUILD THE LANDSCAPE', title: '一块地，一个新世界。', text: '抽一块地，可旋转；至少与已有地块共用一条边。所有相邻边的地形都必须匹配，不能只接角。', points: ['城市接城市，道路接道路，草地接草地。', '先选择位置预览，再明确确认。旋转后不合法的预览会清除。', '无合法落点由服务端弃置并重抽，牌堆耗尽进入终局。'] },
  { tab: '随从', eyebrow: '02 / CHOOSE YOUR ROLE', title: '七枚随从，守住你的选择。', text: '拼入地块后可放一枚随从，也可跳过。只能放在新地块上；对应的整个连通区域不能有任何随从，包括自己的。', points: ['骑士守城市，旅人守道路，修士守修道院。', '区域合并后可能有多枚随从：最多者得全额，并列各得全额。', '先放随从，再为本手完成区域计分；完成区域中的所有随从收回。'] },
  { tab: '计分', eyebrow: '03 / EVERY POINT COUNTS', title: '每一分，都有来处。', text: '城市完成时，每块地和每个纹章各 2 分；道路每块地 1 分。修道院由本格及周围八格组成，完整得 9 分。', points: ['城市和道路均按不同地块去重计数。', '终局未完成城市：每块地与每个纹章各 1 分。', '未完成道路照常每块地 1 分；修道院按本格及实际周围地块计分。'] },
  { tab: '农田', eyebrow: '04 / THE FARMERS', title: '留到终局，收获整片田。', text: '农夫躺在农田里，直到终局才收回。田地被城市与道路分隔；相连田地上的随从也按多数和并列计分。', points: ['每座相邻已完成城市计 3 分，未完成城市不计。', '同一片田的同一座城市只计一次，即使在多块地上接触。', '本平台首版为含农夫的经典基础版，2–5 人，每人 7 枚可用随从。'] },
] as const;
export function Guide() {
   const navigate = useNavigate(); const profile = useAsyncResource(getProfile); const guide = useGuideSteps(guideSteps); const step = guide.current;
  const detail = <div className="cc-guide-tiles">{['D', 'N', 'B', 'V'].map(type => <TileArt type={type} key={type} />)}</div>;
  const official = <a href="https://www.hans-im-glueck.de/wp-content/uploads/2024/11/Carcassonne-v3_Rulesheet_EN_web.pdf" target="_blank" rel="noreferrer">官方规则</a>;
  return <AppShell title="玩法指南" profile={profile.data} compactMobileFooter>{<GameGuidePage visual={<img src={explorer} alt="原创随从探索者" />} facts={[{ icon: <Users />, label: '人数', value: '2–5' }, { icon: <Layers3 />, label: '牌桌', value: '72' }]} tabs={guideSteps.map((item, index) => ({ value: index, label: item.tab }))} index={guide.index} onSelect={guide.select} eyebrow={step.eyebrow} title={step.title} description={step.text} points={step.points} detail={detail} hint="合法操作与最终计分由服务端处理。" primaryLabel={guide.isLast ? '创建房间' : '下一步'} onPrimary={() => guide.isLast ? navigate('/game/carcassonne?create=1') : guide.next()} secondaryAction={official} />}</AppShell>;
}
export function My() {
  const { isMobile } = useMobileViewport(); const profile = useAsyncResource(getProfile); const stats = useGameStats('carcassonne'); const history = useGameHistory({ gameType: 'carcassonne', pageSize: 20 }); const logout = useGameLogout();
  const sentinel = useRef<HTMLDivElement>(null); useInfiniteLoad(sentinel, history.hasMore && !history.loading && !history.error, history.loadMore);
  const items = history.games.map(game => { const me = game.players?.find(player => String(player.userID) === String(profile.data?.id)); return { id: String(game.id), title: `#${game.roomID}`, detail: `${me?.isWinner ? '本局获胜' : `第 ${me?.finalRank ?? '—'} 名`} · ${me?.finalScore ?? 0} 分 · ${Math.round(game.durationSeconds / 60)} 分钟`, href: game.endedAt ? `/game/carcassonne/replay/${game.id}` : undefined }; });
  const summary = [{ label: '完成对局', value: stats.data?.totalGames ?? 0 }, { label: '胜场', value: stats.data?.wins ?? 0 }, { label: '平均得分', value: (stats.data?.avgScore ?? 0).toFixed(1) }];
  const empty = history.error ? <Feedback error>牌局档案暂时无法加载。<ActionButton onClick={history.retry}>重试</ActionButton></Feedback> : isMobile ? <Feedback>还没有牌局记录。<Link className="cc-profile-empty-link" to="/game/carcassonne">去牌桌开一桌</Link></Feedback> : <div className="cc-empty"><BookOpen size={27} /><h3>第一份风景，还没开始。</h3><Link to="/game/carcassonne">进入牌桌</Link></div>;
  return <AppShell title="我的牌局" profile={profile.data} compactMobileFooter>{profile.loading && !profile.data ? <CarcassonneLoading /> : <GameProfilePage avatar={<PlayerAvatar name={profile.data?.name || '建筑师'} avatar={profile.data?.avatar} size={60} />} eyebrow="YOUR CARCASSONNE COLLECTION" name={profile.data?.name || '建筑师'} playerID={profile.data?.id ?? ''} email={profile.data?.email} stats={summary} historyTitle="牌局档案" historyItems={items} emptyHistory={empty} historyHasMore={history.hasMore && !history.error} historyLoading={history.loading} onHistoryLoadMore={history.loadMore} isAdmin={hasAdminRole(profile.data)} logoutPending={logout.pending} logoutError={logout.error} onLogout={() => void logout.run()}  historyError={history.error} onHistoryRetry={history.retry} />}</AppShell>;
}
