import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Flag, Sparkles, Users } from 'lucide-react';
import { GameGuidePage, GameProfilePage, GameRankingsPage } from '@/components/GameUI/GamePublicPages';
import { ResponsiveDialog } from '@/components/GameUI/ResponsiveDialog';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { getProfile, hasAdminRole } from '@/features/game-core/api/auth';
import { useGameHistory } from '@/features/game-core/hooks/useGameHistory';
import { useGameLeaderboard } from '@/features/game-core/hooks/useGameLeaderboard';
import { useGameStats } from '@/features/game-core/hooks/useGameStats';
import { useGameLogout } from '@/features/game-core/hooks/useGameLogout';
import { useGuideSteps } from '@/features/game-core/hooks/useGuideSteps';
import { useInfiniteLoad } from '@/features/game-core/hooks/useInfiniteLoad';
import type { RankLeaderboardEntry } from '@/features/game-core/model/history';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { Avatar, Loading, Shell } from '../../components/Shell';
import { AthletePortrait } from '../../components/Artwork';
import { AthleteDetails } from '../../components/AthleteDetails';
import { athletes, athlete } from '../../model/catalog';
import hero from '../../assets/hero.webp';
const steps = [
  { tab: '组队', title: '四名怪队友，一起出发。', description: '从完整 36 名选手中进行两轮蛇形招募，每人获得四名；第二轮的起始玩家向左移动一位。也可以由房主选择随机组队。', points: ['标准模式支持 3–6 人，真人与 AI 使用同一套规则。', '选秀起始玩家和第一场先手由服务器掷骰决定；最高并列时取次高的唯一玩家，全部并列重掷。'] },
  { tab: '选人', title: '秘密派出，留点后手。', description: '每场从未使用的队友中派出一名。所有人锁定后同时揭晓；未揭晓身份不会发送给其他玩家。', points: ['每名选手整局只能用一次。', '蛋、双胞胎的赛前能力在揭晓后结算，保留原角色棋子。', '四场默认温和 / 狂野交替，也可约定全程温和。'] },
  { tab: '开跑', title: '掷出好运，看好连锁。', description: '轮到你时完成回合开始能力，再掷骰主移动。只有写有“可以”的能力才能放弃，回合外能力也由对应玩家选择。', points: ['主移动、独立移动与传送分别裁决；传送不触发越过。', '绊倒完成当前移动后生效，下次不掷骰并跳过主移动，其他能力仍有效。', '重掷后旧点数视为未发生；同时到格不触发共同停格能力。'] },
  { tab: '计分', title: '两人冲线，本场落定。', description: '第一名获得金杯，第二名获得银章并立即结束比赛。四场累计名次、星格与能力积分，总分最高者获胜，同分共享胜利。', points: ['四场金杯分别 3 / 4 / 5 / 6 分，银章分别 1 / 2 / 3 / 4 分；第四场分值沿用原型作为平台约定。', '下一场由上一场最早淘汰者、或最落后选手所属玩家先手。', '模仿猫独自领先时保留最近复制的能力，也是平台约定。其余规则参考所提供的修订规则书。'] },
] as const;
export function Guide() {
  const profile = useAsyncResource(getProfile), navigate = useNavigate(), guide = useGuideSteps(steps);
  const [catalog, setCatalog] = useState(false), [query, setQuery] = useState(''), [detail, setDetail] = useState('');
  const current = guide.current, a = athlete(detail), filtered = athletes.filter(item => `${item.name} ${item.english} ${item.power}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <Shell title="运动会玩法" profile={profile.data}><GameGuidePage visual={<img src={hero} alt="怪队友开跑插画" />} facts={[{ icon: <Users />, label: '人数', value: '3–6' }, { icon: <Sparkles />, label: '选手', value: '36' }, { icon: <Flag />, label: '赛程', value: '4 场' }]} tabs={steps.map((step, index) => ({ value: index, label: step.tab }))} index={guide.index} onSelect={guide.select} title={current.title} description={current.description} points={current.points} primaryLabel="进入大厅" onPrimary={() => navigate('/game/hunao')} detail={<div className="hn-guide-catalog"><ActionButton variant="quiet" onClick={() => setCatalog(true)}>36 名选手图鉴<ArrowRight size={16} /></ActionButton></div>} />
    {catalog && <ResponsiveDialog themeClassName="hunao-root" title="36 名选手图鉴" onClose={() => setCatalog(false)}><label className="hn-form-field">搜索选手<input aria-label="搜索选手" value={query} onChange={event => setQuery(event.target.value)} placeholder="名称、英文名或能力" /></label><div className="hn-catalog">{filtered.map(item => <button key={item.id} onClick={() => { setDetail(item.id); setCatalog(false); }}><AthletePortrait id={item.id} /><span><b>{item.name}</b><small>{item.power}</small></span></button>)}</div>{!filtered.length && <p>没有匹配选手，换个名字试试。</p>}</ResponsiveDialog>}
    {a && <ResponsiveDialog themeClassName="hunao-root" title={a.name} onClose={() => setDetail('')}><AthleteDetails id={a.id} /></ResponsiveDialog>}
  </Shell>;
}
const isRankEntry = (entry: RankLeaderboardEntry | { totalGames: number }): entry is RankLeaderboardEntry => 'avgRank' in entry;
export function Rankings() {
  const profile = useAsyncResource(getProfile), [mode, setMode] = useState<'rank' | 'games'>('rank'), sentinel = useRef<HTMLDivElement>(null);
  const leaderboard = useGameLeaderboard<RankLeaderboardEntry>({ gameType: 'hunao', pageSize: 20, sort: mode === 'rank' ? 'metric' : 'totalGames', isEntry: isRankEntry });
  useInfiniteLoad(sentinel, leaderboard.hasMore && !leaderboard.loading && !leaderboard.error, leaderboard.loadMore);
  const state = leaderboard.error ? <p role="alert">排行暂时无法加载。<ActionButton onClick={leaderboard.retry}>重试</ActionButton></p> : leaderboard.loading && !leaderboard.entries.length ? <Loading /> : undefined;
  return <Shell title="运动会排行" profile={profile.data}><GameRankingsPage eyebrow="MAGICAL ATHLETE LEADERBOARD" title="把意外，跑成好成绩。" description="平均名次越低越好，统计已结束的完整赛事。" modes={[{ value: 'rank', label: '平均名次' }, { value: 'games', label: '完成场次' }]} mode={mode} onModeChange={setMode} entries={leaderboard.entries.map(entry => ({ id: String(entry.userID), displayName: entry.displayName, avatar: entry.avatar, totalGames: entry.totalGames, metric: entry.avgRank.toFixed(2), metricLabel: '平均名次' }))} currentUserID={String(profile.data?.id ?? '')} renderAvatar={entry => <Avatar name={entry.displayName} avatar={entry.avatar} size={32} />} state={state} footer={<div ref={sentinel} />} /></Shell>;
}
export function My() {
  const profile = useAsyncResource(getProfile), stats = useGameStats('hunao'), history = useGameHistory({ gameType: 'hunao', pageSize: 20 }), logout = useGameLogout();
  const sentinel = useRef<HTMLDivElement>(null); useInfiniteLoad(sentinel, history.hasMore && !history.loading && !history.error, history.loadMore);
  const items = history.games.map(game => { const me = game.players?.find(player => String(player.userID) === String(profile.data?.id)); return { id: String(game.id), title: `#${game.roomID}`, detail: `第 ${me?.finalRank ?? '—'} 名 · ${me?.finalScore ?? 0} 分 · ${Math.round(game.durationSeconds / 60)} 分钟`, href: game.endedAt ? `/game/hunao/replay/${game.id}` : undefined }; });
  return <Shell title="我的赛事" profile={profile.data}>{profile.loading && !profile.data ? <Loading /> : <GameProfilePage avatar={<Avatar name={profile.data?.name || '运动会玩家'} avatar={profile.data?.avatar} size={60} />} name={profile.data?.name || '运动会玩家'} email={profile.data?.email} playerID={profile.data?.id ?? ''} stats={[{ label: '完成赛事', value: stats.data?.totalGames ?? 0 }, { label: '胜场', value: stats.data?.wins ?? 0 }, { label: '平均积分', value: (stats.data?.avgScore ?? 0).toFixed(1) }]} historyTitle="赛事记录" historyItems={items} emptyHistory={<p>第一场运动会，还没开始。<Link to="/game/hunao">去组个队伍</Link></p>} historyHasMore={history.hasMore && !history.error} historyLoading={history.loading} onHistoryLoadMore={history.loadMore} historyError={history.error} onHistoryRetry={history.retry} isAdmin={hasAdminRole(profile.data)} logoutPending={logout.pending} logoutError={logout.error} onLogout={() => void logout.run()} />}</Shell>;
}
