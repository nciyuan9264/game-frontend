import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Leaf, Users } from 'lucide-react';
import { GameGuidePage, GameProfilePage, GameRankingsPage } from '@/components/GameUI/GamePublicPages';
import { GameResourceState } from '@/components/GameUI/GameResourceState';
import { getProfile, hasAdminRole } from '@/features/game-core/api/auth';
import { useGameHistory } from '@/features/game-core/hooks/useGameHistory';
import { useGameLeaderboard } from '@/features/game-core/hooks/useGameLeaderboard';
import { useGameLogout } from '@/features/game-core/hooks/useGameLogout';
import { useGameStats } from '@/features/game-core/hooks/useGameStats';
import { useGuideSteps } from '@/features/game-core/hooks/useGuideSteps';
import { useInfiniteLoad } from '@/features/game-core/hooks/useInfiniteLoad';
import type { LeaderboardEntry, RankLeaderboardEntry } from '@/features/game-core/model/history';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { landscape } from '../assets/illustrations';
import { AppShell, Loading, PlayerAvatar } from '../components/Shell';
import { guideSteps } from '../model/cards';
const isRank = (entry: LeaderboardEntry): entry is RankLeaderboardEntry => 'avgRank' in entry;
export function Rankings() {
  const profile = useAsyncResource(getProfile); const [mode, setMode] = useState<'rank' | 'games'>('rank'); const end = useRef<HTMLDivElement>(null);
  const ranks = useGameLeaderboard<RankLeaderboardEntry>({ gameType: 'cascadia', sort: mode === 'rank' ? 'metric' : 'totalGames', pageSize: 20, isEntry: isRank });
  useInfiniteLoad(end, ranks.hasMore && !ranks.loading && !ranks.error, ranks.loadMore);
  return <AppShell title="旅行者排行" profile={profile.data}><GameRankingsPage eyebrow="THE CASCADIA JOURNAL" title="每段旅程，都留下新的风景。" description="按平均名次比较稳定发挥，越低越好。" modes={[{ value: 'rank', label: '平均名次' }, { value: 'games', label: '完成场次' }]} mode={mode} onModeChange={setMode} entries={ranks.entries.map(entry => ({ id: String(entry.userID), displayName: entry.displayName, avatar: entry.avatar, totalGames: entry.totalGames, metric: entry.avgRank.toFixed(2), metricLabel: '平均名次' }))} currentUserID={String(profile.data?.id ?? '')} renderAvatar={entry => <PlayerAvatar name={entry.displayName} avatar={entry.avatar} />} state={ranks.error ? <GameResourceState kind="error" title="榜单暂时无法加载。" actionLabel="重试" onAction={ranks.retry} /> : ranks.loading && !ranks.entries.length ? <Loading title="正在翻开旅行者榜单。" /> : undefined} footer={<div ref={end} />} /></AppShell>;
}
export function Guide() {
  const navigate = useNavigate(); const profile = useAsyncResource(getProfile); const guide = useGuideSteps(guideSteps);
  return <AppShell title="玩法图鉴" profile={profile.data}><GameGuidePage visual={<img src={landscape} alt="山河相连的卡塞卡地亚" />} visualFill facts={[{ icon: <Users />, value: '1–4', label: '位旅行者' }, { icon: <Leaf />, value: '20', label: '手选择' }]} tabs={guideSteps.map((step, value) => ({ value, label: step.tab }))} index={guide.index} onSelect={guide.select} eyebrow="THE CASCADIA GUIDE" title={guide.current.title} description={guide.current.text} primaryLabel="走进山野" onPrimary={() => navigate('/game/cascadia')} secondaryAction={<a href="https://www.alderac.com/wp-content/uploads/2021/08/Cascadia-Rules.pdf" target="_blank" rel="noreferrer">发行商规则</a>} /></AppShell>;
}
export function My() {
  const profile = useAsyncResource(getProfile); const history = useGameHistory({ gameType: 'cascadia', pageSize: 20 }); const stats = useGameStats('cascadia'); const logout = useGameLogout();
  const items = history.games.map(game => { const self = game.players?.find(player => String(player.userID) === String(profile.data?.id)); return { id: String(game.id), title: `#${game.roomID}`, detail: `${self?.isWinner ? '本局获胜' : `第 ${self?.finalRank ?? '—'} 名`} · ${self?.finalScore ?? 0} 分`, href: game.endedAt ? `/game/cascadia/replay/${game.id}` : undefined }; });
  return <AppShell title="旅程手记" profile={profile.data}>{profile.loading && !profile.data ? <Loading /> : <GameProfilePage avatar={<PlayerAvatar name={profile.data?.name || '旅行者'} avatar={profile.data?.avatar} size={60} />} name={profile.data?.name || '旅行者'} playerID={profile.data?.id ?? ''} email={profile.data?.email} eyebrow="YOUR FIELD JOURNAL" stats={[{ label: '完成旅程', value: stats.data?.totalGames ?? 0 }, { label: '胜场', value: stats.data?.wins ?? 0 }, { label: '平均得分', value: (stats.data?.avgScore ?? 0).toFixed(1) }]} historyTitle="旅程手记" historyItems={items} historyHasMore={history.hasMore && !history.error} historyLoading={history.loading} onHistoryLoadMore={history.loadMore} historyError={history.error} onHistoryRetry={history.retry} emptyHistory={<GameResourceState kind="empty" title="第一片山野，等你落下一块地。" detail={<Link to="/game/cascadia">开启旅程</Link>} />} isAdmin={hasAdminRole(profile.data)} logoutPending={logout.pending} logoutError={logout.error} onLogout={() => void logout.run()} />}</AppShell>;
}
