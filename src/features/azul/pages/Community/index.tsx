import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Layers3, Trophy, Users } from 'lucide-react';
import { GameMobileGuide, GameMobileProfile, GameMobileRankings } from '@/components/GameUI/GamePublicMobile';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameTabs } from '@/components/GameUI/GameTabs';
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
import { bird, Tile } from '../../components/Artwork';
import { AzulLoading } from '../../components/LoadingState';

const isRankEntry = (entry: RankLeaderboardEntry | { totalGames: number }): entry is RankLeaderboardEntry => 'avgRank' in entry;
export function Rankings() {
  const { isMobile } = useMobileViewport(); const profile = useAsyncResource(getProfile); const [mode, setMode] = useState<'rank' | 'games'>('rank'); const sentinel = useRef<HTMLDivElement>(null);
  const leaderboard = useGameLeaderboard<RankLeaderboardEntry>({ gameType: 'azul', pageSize: 20, sort: mode === 'rank' ? 'metric' : 'totalGames', isEntry: isRankEntry });
  useInfiniteLoad(sentinel, leaderboard.hasMore && !leaderboard.loading && !leaderboard.error, leaderboard.loadMore);
  const state = leaderboard.error ? <Feedback error>工坊榜单暂时无法加载。<ActionButton onClick={leaderboard.retry}>重试</ActionButton></Feedback> : leaderboard.loading && !leaderboard.entries.length ? <AzulLoading title="正在整理工坊榜单。" /> : undefined;
  const modes = [{ value: 'rank' as const, label: '平均名次' }, { value: 'games' as const, label: '完成场次' }];
  return <AppShell title="工坊排行" profile={profile.data}>{isMobile ? <GameMobileRankings eyebrow="AZULEJO LEADERBOARD" title="每一手，都有巧思。" description="以平均名次衡量稳定发挥，越低越好。" modes={modes} mode={mode} onModeChange={setMode} entries={leaderboard.entries.map(entry => ({ id: String(entry.userID), displayName: entry.displayName, avatar: entry.avatar, totalGames: entry.totalGames, metric: entry.avgRank.toFixed(2), metricLabel: '平均名次' }))} currentUserID={String(profile.data?.id ?? '')} renderAvatar={entry => <PlayerAvatar name={entry.displayName} avatar={entry.avatar} size={29} />} state={state} footer={<div ref={sentinel} />} />
    : <div className="az-community"><header><small>AZULEJO LEADERBOARD</small><h1>每一手，都有巧思。</h1><p>平均名次越低越好；只统计完整线上对局。</p></header><GameTabs items={modes} value={mode} onChange={setMode} ariaLabel="排行榜模式" />{state}<section className="az-ranking-list"><header><span>名次</span><span>工匠</span><span>完成场次</span><span>平均名次</span></header>{leaderboard.entries.map((entry, index) => <article key={entry.userID}><b>{index + 1}</b><span><PlayerAvatar name={entry.displayName} avatar={entry.avatar} />{entry.displayName}</span><span>{entry.totalGames}</span><strong>{entry.avgRank.toFixed(2)}</strong></article>)}{!leaderboard.loading && !leaderboard.error && !leaderboard.entries.length && <div className="az-empty"><Trophy size={32} /><h3>榜单等待第一份作品。</h3><p>完成有效对局后，真实成绩会出现在这里。</p></div>}<div ref={sentinel} /></section></div>}</AppShell>;
}
const guideSteps = [
  { tab: '拿砖', eyebrow: '01 / PICK A COLOUR', title: '拿整组，放一行。', text: '从一间工坊或中央区，拿走全部同色花砖。工坊剩余的颜色移到中央，不能跨来源或只拿其中几块。', points: ['2、3、4 人分别使用 5、7、9 间工坊。', '首次从中央拿砖，同时领取先手标记。', '选砖与选行只是预览，明确确认后才完成这一手。'] },
  { tab: '花纹行', eyebrow: '02 / FIND THE RIGHT LINE', title: '刚好填满，才是真的巧。', text: '花纹行容量依次为 1–5，只容纳同色。对应墙面横行已经有这个颜色，就不能再放。', points: ['整组花砖只能进入同一行。', '溢出进入地板，也可以整组放入地板。', '未完成的花纹行会保留到下一轮。'] },
  { tab: '铺墙', eyebrow: '03 / TILE YOUR WALL', title: '相邻的花砖，会连成分数。', text: '公共砖源拿空后，满行从上到下移一砖上墙。同一行其余砖进入弃砖区。', points: ['独立一砖得 1 分。', '横竖都有相邻砖时，两个连续方向分别计分后相加。', '地板依次扣 1、1、2、2、2、3、3，最多 14 分，分数不低于 0。'] },
  { tab: '终局', eyebrow: '04 / FINISH YOUR WORK', title: '一整行，开启最后的计分。', text: '任何玩家完成整条墙面横行后，先完成本轮所有玩家的铺墙和扣分，再算终局奖励。', points: ['每条完整横行 +2，竖列 +7，同色五砖 +10。', '总分最高者获胜；同分比较完整横行数。', '仍相同则共享胜利。每手 60 秒，超时自动执行合法操作。'] },
] as const;
export function Guide() {
  const { isMobile } = useMobileViewport(); const navigate = useNavigate(); const profile = useAsyncResource(getProfile); const guide = useGuideSteps(guideSteps); const step = guide.current;
  const detail = <div className="az-guide-tiles">{[0, 1, 2, 3, 4].map(color => <Tile color={color} key={color} label />)}</div>;
  const official = <a href="https://cdn.svc.asmodee.net/production-unboxnowcom/uploads/sites/6/2022/06/en-azul-rules.pdf" target="_blank" rel="noreferrer">官方规则</a>;
  return <AppShell title="玩法指南" profile={profile.data} compactMobileFooter>{isMobile ? <GameMobileGuide visual={<img src={bird} alt="原创瓷燕向导" />} facts={[{ icon: <Users />, label: '人数', value: '2–4' }, { icon: <Layers3 />, label: '工坊', value: '5 / 7 / 9' }]} tabs={guideSteps.map((item, index) => ({ value: index, label: item.tab }))} index={guide.index} onSelect={guide.select} eyebrow={step.eyebrow} title={step.title} description={step.text} points={step.points} detail={detail} hint="合法操作与最终计分由服务端处理。" primaryLabel="去工坊试一手" onPrimary={() => navigate('/game/azul')} secondaryAction={official} />
    : <div className="az-community az-guide"><aside><img src={bird} alt="原创瓷燕向导" /><h2>瓷燕的花砖课堂</h2><p>五色花砖，一手巧思。</p></aside><section><GameTabs items={guideSteps.map((item, index) => ({ value: index, label: item.tab }))} value={guide.index} onChange={guide.select} ariaLabel="玩法章节" /><small>{step.eyebrow}</small><h1>{step.title}</h1><p>{step.text}</p><ol>{step.points.map(point => <li key={point}>{point}</li>)}</ol>{detail}<nav><ActionButton variant="primary" onClick={() => navigate('/game/azul')}>去工坊试一手<ArrowRight size={17} /></ActionButton>{official}</nav></section></div>}</AppShell>;
}
export function My() {
  const { isMobile } = useMobileViewport(); const profile = useAsyncResource(getProfile); const stats = useGameStats('azul'); const history = useGameHistory({ gameType: 'azul', pageSize: 20 }); const logout = useGameLogout();
  const sentinel = useRef<HTMLDivElement>(null); useInfiniteLoad(sentinel, history.hasMore && !history.loading && !history.error, history.loadMore);
  const items = history.games.map(game => { const me = game.players?.find(player => String(player.userID) === String(profile.data?.id)); return { id: String(game.id), title: `#${game.roomID}`, detail: `${me?.isWinner ? '本局获胜' : `第 ${me?.finalRank ?? '—'} 名`} · ${me?.finalScore ?? 0} 分 · ${Math.round(game.durationSeconds / 60)} 分钟`, href: game.endedAt ? `/game/azul/replay/${game.id}` : undefined }; });
  const summary = [{ label: '完成对局', value: stats.data?.totalGames ?? 0 }, { label: '胜场', value: stats.data?.wins ?? 0 }, { label: '平均得分', value: (stats.data?.avgScore ?? 0).toFixed(1) }];
  const empty = history.error ? <Feedback error>作品档案暂时无法加载。<ActionButton onClick={history.retry}>重试</ActionButton></Feedback> : isMobile ? <Feedback>还没有作品记录。<Link className="az-profile-empty-link" to="/game/azul">去工坊开一桌</Link></Feedback> : <div className="az-empty"><BookOpen size={27} /><h3>第一份作品，还没开始。</h3><Link to="/game/azul">进入工坊</Link></div>;
  return <AppShell title="我的作品" profile={profile.data} compactMobileFooter>{profile.loading && !profile.data ? <AzulLoading /> : isMobile ? <GameMobileProfile avatar={<PlayerAvatar name={profile.data?.name || '花砖玩家'} avatar={profile.data?.avatar} size={60} />} eyebrow="YOUR AZULEJO COLLECTION" name={profile.data?.name || '花砖玩家'} playerID={profile.data?.id ?? ''} email={profile.data?.email} stats={summary} historyTitle="作品档案" historyItems={items} emptyHistory={empty} historyHasMore={history.hasMore && !history.error} historyLoading={history.loading} onHistoryLoadMore={history.loadMore} isAdmin={hasAdminRole(profile.data)} logoutPending={logout.pending} logoutError={logout.error} onLogout={() => void logout.run()} />
    : <div className="az-community az-profile-page"><header><small>YOUR AZULEJO COLLECTION</small><h1>每一份作品，都留得住。</h1></header><div className="az-profile-layout"><section><a href="https://auth.gamebus.online/profile" aria-label="编辑个人资料"><PlayerAvatar name={profile.data?.name || '花砖玩家'} avatar={profile.data?.avatar} size={72} /></a><h2>{profile.data?.name}</h2><p>{profile.data?.email}</p><div className="az-facts">{summary.map(stat => <span key={stat.label}><b>{stat.value}</b><small>{stat.label}</small></span>)}</div></section><section><h2>作品档案</h2>{items.length ? items.map(item => <Link className="az-history-row" key={item.id} to={item.href ?? '/game/azul'}><div><b>{item.title}</b><p>{item.detail}</p></div><span>查看回放<ArrowRight size={16} /></span></Link>) : empty}<div ref={sentinel} /></section></div></div>}</AppShell>;
}
