import { GameGuideActions, GameGuideHint } from '@/components/GameUI/GameGuideControls';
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
import { explorer, TileArt } from '../../components/Artwork';
import { CarcassonneLoading } from '../../components/LoadingState';

const isRankEntry = (entry: RankLeaderboardEntry | { totalGames: number }): entry is RankLeaderboardEntry => 'avgRank' in entry;
export function Rankings() {
  const { isMobile } = useMobileViewport(); const profile = useAsyncResource(getProfile); const [mode, setMode] = useState<'rank' | 'games'>('rank'); const sentinel = useRef<HTMLDivElement>(null);
  const leaderboard = useGameLeaderboard<RankLeaderboardEntry>({ gameType: 'carcassonne', pageSize: 20, sort: mode === 'rank' ? 'metric' : 'totalGames', isEntry: isRankEntry });
  useInfiniteLoad(sentinel, leaderboard.hasMore && !leaderboard.loading && !leaderboard.error, leaderboard.loadMore);
  const state = leaderboard.error ? <Feedback error>拼城榜单暂时无法加载。<ActionButton onClick={leaderboard.retry}>重试</ActionButton></Feedback> : leaderboard.loading && !leaderboard.entries.length ? <CarcassonneLoading title="正在整理拼城榜单。" /> : undefined;
  const modes = [{ value: 'rank' as const, label: '平均名次' }, { value: 'games' as const, label: '完成场次' }];
  return <AppShell title="建筑师排行" profile={profile.data}>{isMobile ? <GameMobileRankings eyebrow="CARCASSONNE LEADERBOARD" title="每一块，都连成风景。" description="以平均名次衡量稳定发挥，越低越好。" modes={modes} mode={mode} onModeChange={setMode} entries={leaderboard.entries.map(entry => ({ id: String(entry.userID), displayName: entry.displayName, avatar: entry.avatar, totalGames: entry.totalGames, metric: entry.avgRank.toFixed(2), metricLabel: '平均名次' }))} currentUserID={String(profile.data?.id ?? '')} renderAvatar={entry => <PlayerAvatar name={entry.displayName} avatar={entry.avatar} size={29} />} state={state} footer={<div ref={sentinel} />} />
    : <div className="cc-community"><header><small>CARCASSONNE LEADERBOARD</small><h1>每一块，都连成风景。</h1><p>平均名次越低越好；只统计完整线上对局。</p></header><GameTabs appearance="underline" items={modes} value={mode} onChange={setMode} ariaLabel="排行榜模式" />{state}<section className="cc-ranking-list"><header><span>名次</span><span>建筑师</span><span>完成场次</span><span>平均名次</span></header>{leaderboard.entries.map((entry, index) => <article key={entry.userID}><b>{index + 1}</b><span><PlayerAvatar name={entry.displayName} avatar={entry.avatar} />{entry.displayName}</span><span>{entry.totalGames}</span><strong>{entry.avgRank.toFixed(2)}</strong></article>)}{!leaderboard.loading && !leaderboard.error && !leaderboard.entries.length && <div className="cc-empty"><Trophy size={32} /><h3>榜单等待第一份风景。</h3><p>完成有效对局后，真实成绩会出现在这里。</p></div>}<div ref={sentinel} /></section></div>}</AppShell>;
}
const guideSteps = [
  { tab: '拼接', eyebrow: '01 / BUILD THE LANDSCAPE', title: '一块地，一个新世界。', text: '抽一块地，可旋转；至少与已有地块共用一条边。所有相邻边的地形都必须匹配，不能只接角。', points: ['城市接城市，道路接道路，草地接草地。', '先选择位置预览，再明确确认。旋转后不合法的预览会清除。', '无合法落点由服务端弃置并重抽，牌堆耗尽进入终局。'] },
  { tab: '随从', eyebrow: '02 / CHOOSE YOUR ROLE', title: '七枚随从，守住你的选择。', text: '拼入地块后可放一枚随从，也可跳过。只能放在新地块上；对应的整个连通区域不能有任何随从，包括自己的。', points: ['骑士守城市，旅人守道路，修士守修道院。', '区域合并后可能有多枚随从：最多者得全额，并列各得全额。', '先放随从，再为本手完成区域计分；完成区域中的所有随从收回。'] },
  { tab: '计分', eyebrow: '03 / EVERY POINT COUNTS', title: '每一分，都有来处。', text: '城市完成时，每块地和每个纹章各 2 分；道路每块地 1 分。修道院由本格及周围八格组成，完整得 9 分。', points: ['城市和道路均按不同地块去重计数。', '终局未完成城市：每块地与每个纹章各 1 分。', '未完成道路照常每块地 1 分；修道院按本格及实际周围地块计分。'] },
  { tab: '农田', eyebrow: '04 / THE FARMERS', title: '留到终局，收获整片田。', text: '农夫躺在农田里，直到终局才收回。田地被城市与道路分隔；相连田地上的随从也按多数和并列计分。', points: ['每座相邻已完成城市计 3 分，未完成城市不计。', '同一片田的同一座城市只计一次，即使在多块地上接触。', '本平台首版为含农夫的经典基础版，2–5 人，每人 7 枚可用随从。'] },
] as const;
export function Guide() {
  const { isMobile } = useMobileViewport(); const navigate = useNavigate(); const profile = useAsyncResource(getProfile); const guide = useGuideSteps(guideSteps); const step = guide.current;
  const nextLabel = guide.isLast ? '创建房间' : '下一步';
  const advance = () => guide.isLast ? navigate('/game/carcassonne?create=1') : guide.next();
  const hint = '相邻地形必须匹配；随从只能放入未被占领的区域。';
  const detail = <div className="cc-guide-tiles">{['D', 'N', 'B', 'V'].map(type => <TileArt type={type} key={type} />)}</div>;
  const official = <a href="https://www.hans-im-glueck.de/wp-content/uploads/2024/11/Carcassonne-v3_Rulesheet_EN_web.pdf" target="_blank" rel="noreferrer">官方规则</a>;
  return <AppShell title="玩法指南" profile={profile.data} compactMobileFooter>{isMobile ? <GameMobileGuide visual={<img src={explorer} alt="原创随从探索者" />} facts={[{ icon: <Users />, label: '人数', value: '2–5' }, { icon: <Layers3 />, label: '牌桌', value: '72' }]} tabs={guideSteps.map((item, index) => ({ value: index, label: item.tab }))} index={guide.index} onSelect={guide.select} eyebrow={step.eyebrow} title={step.title} description={step.text} points={step.points} detail={detail} hint={hint} primaryLabel={nextLabel} onPrimary={advance} secondaryAction={official} />
    : <div className="cc-community cc-guide"><aside><img src={explorer} alt="原创随从探索者" /><h2>建筑师的拼城课堂</h2><p>不同地形的地块，一个新世界。</p></aside><section><GameTabs appearance="underline" items={guideSteps.map((item, index) => ({ value: index, label: item.tab }))} value={guide.index} onChange={guide.select} ariaLabel="玩法章节" /><small>{step.eyebrow}</small><h1>{step.title}</h1><p>{step.text}</p><ol>{step.points.map(point => <li key={point}>{point}</li>)}</ol>{detail}<GameGuideHint>{hint}</GameGuideHint><GameGuideActions><ActionButton variant="primary" onClick={advance}>{nextLabel}<ArrowRight size={17} /></ActionButton>{official}</GameGuideActions></section></div>}</AppShell>;
}
export function My() {
  const { isMobile } = useMobileViewport(); const profile = useAsyncResource(getProfile); const stats = useGameStats('carcassonne'); const history = useGameHistory({ gameType: 'carcassonne', pageSize: 20 }); const logout = useGameLogout();
  const sentinel = useRef<HTMLDivElement>(null); useInfiniteLoad(sentinel, history.hasMore && !history.loading && !history.error, history.loadMore);
  const items = history.games.map(game => { const me = game.players?.find(player => String(player.userID) === String(profile.data?.id)); return { id: String(game.id), title: `#${game.roomID}`, detail: `${me?.isWinner ? '本局获胜' : `第 ${me?.finalRank ?? '—'} 名`} · ${me?.finalScore ?? 0} 分 · ${Math.round(game.durationSeconds / 60)} 分钟`, href: game.endedAt ? `/game/carcassonne/replay/${game.id}` : undefined }; });
  const summary = [{ label: '完成对局', value: stats.data?.totalGames ?? 0 }, { label: '胜场', value: stats.data?.wins ?? 0 }, { label: '平均得分', value: (stats.data?.avgScore ?? 0).toFixed(1) }];
  const empty = history.error ? <Feedback error>牌局档案暂时无法加载。<ActionButton onClick={history.retry}>重试</ActionButton></Feedback> : isMobile ? <Feedback>还没有牌局记录。<Link className="cc-profile-empty-link" to="/game/carcassonne">去牌桌开一桌</Link></Feedback> : <div className="cc-empty"><BookOpen size={27} /><h3>第一份风景，还没开始。</h3><Link to="/game/carcassonne">进入牌桌</Link></div>;
  return <AppShell title="我的牌局" profile={profile.data} compactMobileFooter>{profile.loading && !profile.data ? <CarcassonneLoading /> : isMobile ? <GameMobileProfile avatar={<PlayerAvatar name={profile.data?.name || '建筑师'} avatar={profile.data?.avatar} size={60} />} eyebrow="YOUR CARCASSONNE COLLECTION" name={profile.data?.name || '建筑师'} playerID={profile.data?.id ?? ''} email={profile.data?.email} stats={summary} historyTitle="牌局档案" historyItems={items} emptyHistory={empty} historyHasMore={history.hasMore && !history.error} historyLoading={history.loading} onHistoryLoadMore={history.loadMore} isAdmin={hasAdminRole(profile.data)} logoutPending={logout.pending} logoutError={logout.error} onLogout={() => void logout.run()} />
    : <div className="cc-community cc-profile-page"><header><small>YOUR CARCASSONNE COLLECTION</small><h1>每一局，都留得住。</h1></header><div className="cc-profile-layout"><section><a href="https://auth.gamebus.online/profile" aria-label="编辑个人资料"><PlayerAvatar name={profile.data?.name || '建筑师'} avatar={profile.data?.avatar} size={72} /></a><h2>{profile.data?.name}</h2><p>{profile.data?.email}</p><div className="cc-facts">{summary.map(stat => <span key={stat.label}><b>{stat.value}</b><small>{stat.label}</small></span>)}</div></section><section><h2>牌局档案</h2>{items.length ? items.map(item => <Link className="cc-history-row" key={item.id} to={item.href ?? '/game/carcassonne'}><div><b>{item.title}</b><p>{item.detail}</p></div><span>查看回放<ArrowRight size={16} /></span></Link>) : empty}<div ref={sentinel} /></section></div></div>}</AppShell>;
}
