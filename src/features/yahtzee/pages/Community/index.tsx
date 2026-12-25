import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Dices, Users } from 'lucide-react';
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
import { bird } from '../../components/Artwork';
import { YahtzeeLoading } from '../../components/LoadingState';

const isRankEntry = (entry: RankLeaderboardEntry | { totalGames: number }): entry is RankLeaderboardEntry => 'avgRank' in entry;
export function Rankings() {
   const profile = useAsyncResource(getProfile); const [mode, setMode] = useState<'rank' | 'games'>('rank'); const sentinel = useRef<HTMLDivElement>(null);
  const leaderboard = useGameLeaderboard<RankLeaderboardEntry>({ gameType: 'yahtzee', pageSize: 20, sort: mode === 'rank' ? 'metric' : 'totalGames', isEntry: isRankEntry });
  useInfiniteLoad(sentinel, leaderboard.hasMore && !leaderboard.loading && !leaderboard.error, leaderboard.loadMore);
  const state = leaderboard.error ? <Feedback error>骰桌榜单暂时无法加载。<ActionButton onClick={leaderboard.retry}>重试</ActionButton></Feedback> : leaderboard.loading && !leaderboard.entries.length ? <YahtzeeLoading title="正在整理骰桌榜单。" /> : undefined;
  const modes = [{ value: 'rank' as const, label: '平均名次' }, { value: 'games' as const, label: '完成场次' }];
  return <AppShell title="骰桌排行" profile={profile.data}>{<GameRankingsPage eyebrow="YAHTZEE LEADERBOARD" title="让每一手，都算数。" description="以平均名次衡量稳定发挥，越低越好。" modes={modes} mode={mode} onModeChange={setMode} entries={leaderboard.entries.map(entry => ({ id: String(entry.userID), displayName: entry.displayName, avatar: entry.avatar, totalGames: entry.totalGames, metric: entry.avgRank.toFixed(2), metricLabel: '平均名次' }))} currentUserID={String(profile.data?.id ?? '')} renderAvatar={entry => <PlayerAvatar name={entry.displayName} avatar={entry.avatar} size={29} />} state={state} footer={<div ref={sentinel} />} />}</AppShell>;
}
const guideSteps = [
  { tab: '掷骰', eyebrow: '01 / ROLL & KEEP', title: '五颗骰子，三次机会。', text: '第一掷必须掷全部五颗。之后可以保留任意骰子，只重掷未保留的部分；不必用完三次就能计分。', points: ['点击骰子保留，再点一次松开；骰子位置不会重排。', '第三掷后选择计分类别，不能继续重掷。', '每手 120 秒；超时由 AI 代为完成合法计分。'] },
  { tab: '计分', eyebrow: '02 / MAKE IT COUNT', title: '先比较，再把好分入账。', text: '每手选择一个空类别。点击先看预览，确认之后才计分并结束这手。每位玩家填完十三项后，以总分决定名次；同分并列。', points: ['三条 / 四条：至少三颗 / 四颗同点，记五颗总和。', '葫芦：恰好三颗加两颗同点，25 分；首次五同不算葫芦。', '小顺子四个连续点数 30 分，大顺子五个连续点数 40 分；重复点数不影响小顺子。'] },
  { tab: '奖励', eyebrow: '03 / A LITTLE STRATEGY', title: '把 63，变成额外 35。', text: '一点到六点只累计对应点数的骰子。点数区累计达到或超过 63 分，额外奖励 35 分。每个点数留三颗，刚好是 63。', points: ['三颗六点填六点，得 18 分；其余骰子不计入这一栏。', '恰好 63 分也获得奖励，不需要超过。', '计分预览会显示本手是否触发奖励，确认才入账。'] },
  { tab: '五同', eyebrow: '04 / YAHTZEE & JOKER', title: '五颗同点，好运还有下一手。', text: 'Yahtzee 五颗同点得 50 分。该栏已记 50 后再次五同，额外获得 100；该栏原来记 0，没有额外奖励，但仍遵循 Joker 顺序。', points: ['对应点数栏为空，必须先填它。', '对应点数栏已填，选择空组合栏；葫芦 / 小顺子 / 大顺子可记 25 / 30 / 40。', '组合区也全填完，才能选择其他空点数栏记 0。'] },
  { tab: '取舍', eyebrow: '05 / EVERY CHOICE MATTERS', title: '有时候，0 分也是一个决定。', text: '没有合适组合也要选择一栏记 0。确认之后无法改写；0 分弹窗可以取消，回到当前手继续比较。', points: ['机会没有组合要求，直接记录五颗骰子总和。', '当前分数高，未必是最好的长期选择。', '单人挑战或 2–4 人同桌，使用同一套经典规则。'] },
] as const;
export function Guide() {
   const navigate = useNavigate(); const profile = useAsyncResource(getProfile); const guide = useGuideSteps(guideSteps); const step = guide.current;
  const official = <a href="https://www.hasbro.com/common/instruct/yahtzee.pdf" target="_blank" rel="noreferrer">Hasbro 官方规则</a>;
  return <AppShell title="玩法指南" profile={profile.data} compactMobileFooter>{<GameGuidePage visual={<img src={bird} alt="原创小骰子向导" />} facts={[{ icon: <Users />, label: '人数', value: '1–4' }, { icon: <Dices />, label: '计分', value: '13 项' }]} tabs={guideSteps.map((item, index) => ({ value: index, label: item.tab }))} index={guide.index} onSelect={guide.select} eyebrow={step.eyebrow} title={step.title} description={step.text} points={step.points} hint="确认才计分；每手都可以提前结束。" primaryLabel={guide.isLast ? '创建房间' : '下一步'} onPrimary={() => guide.isLast ? navigate('/game/yahtzee?create=1') : guide.next()} secondaryAction={official} />}</AppShell>;
}
export function My() {
  const { isMobile } = useMobileViewport(); const profile = useAsyncResource(getProfile); const stats = useGameStats('yahtzee'); const history = useGameHistory({ gameType: 'yahtzee', pageSize: 20 }); const logout = useGameLogout();
  const sentinel = useRef<HTMLDivElement>(null); useInfiniteLoad(sentinel, history.hasMore && !history.loading && !history.error, history.loadMore);
  const items = history.games.map(game => { const me = game.players?.find(player => String(player.userID) === String(profile.data?.id)); return { id: String(game.id), title: `#${game.roomID}`, detail: `${me?.isWinner ? '本局获胜' : `第 ${me?.finalRank ?? '—'} 名`} · ${me?.finalScore ?? 0} 分 · ${Math.round(game.durationSeconds / 60)} 分钟`, href: game.endedAt ? `/game/yahtzee/replay/${game.id}` : undefined }; });
  const summary = [{ label: '完成对局', value: stats.data?.totalGames ?? 0 }, { label: '胜场', value: stats.data?.wins ?? 0 }, { label: '平均得分', value: (stats.data?.avgScore ?? 0).toFixed(1) }];
  const empty = history.error ? <Feedback error>牌局记录暂时无法加载。<ActionButton onClick={history.retry}>重试</ActionButton></Feedback> : isMobile ? <Feedback>还没有牌局记录。<Link className="yz-profile-empty-link" to="/game/yahtzee">去骰桌开一桌</Link></Feedback> : <div className="yz-empty"><BookOpen size={27} /><h3>第一局，还没开始。</h3><Link to="/game/yahtzee">进入骰桌</Link></div>;
  return <AppShell title="我的牌局" profile={profile.data} compactMobileFooter>{profile.loading && !profile.data ? <YahtzeeLoading /> : <GameProfilePage avatar={<PlayerAvatar name={profile.data?.name || '骰桌玩家'} avatar={profile.data?.avatar} size={60} />} eyebrow="YOUR YAHTZEE GAMES" name={profile.data?.name || '骰桌玩家'} playerID={profile.data?.id ?? ''} email={profile.data?.email} stats={summary} historyTitle="牌局记录" historyItems={items} emptyHistory={empty} historyHasMore={history.hasMore && !history.error} historyLoading={history.loading} onHistoryLoadMore={history.loadMore} isAdmin={hasAdminRole(profile.data)} logoutPending={logout.pending} logoutError={logout.error} onLogout={() => void logout.run()}  historyError={history.error} onHistoryRetry={history.retry} />}</AppShell>;
}
