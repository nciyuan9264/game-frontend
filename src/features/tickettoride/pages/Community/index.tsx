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
import { kit } from '../../components/Artwork';
import { TicketToRideLoading } from '../../components/LoadingState';

const isRankEntry = (entry: RankLeaderboardEntry | { totalGames: number }): entry is RankLeaderboardEntry => 'avgRank' in entry;
export function Rankings() {
  const { isMobile } = useMobileViewport(); const profile = useAsyncResource(getProfile); const [mode, setMode] = useState<'rank' | 'games'>('rank'); const sentinel = useRef<HTMLDivElement>(null);
  const leaderboard = useGameLeaderboard<RankLeaderboardEntry>({ gameType: 'tickettoride', pageSize: 20, sort: mode === 'rank' ? 'metric' : 'totalGames', isEntry: isRankEntry });
  useInfiniteLoad(sentinel, leaderboard.hasMore && !leaderboard.loading && !leaderboard.error, leaderboard.loadMore);
  const state = leaderboard.error ? <Feedback error>铁路榜单暂时无法加载。<ActionButton onClick={leaderboard.retry}>重试</ActionButton></Feedback> : leaderboard.loading && !leaderboard.entries.length ? <TicketToRideLoading title="正在整理铁路榜单。" /> : undefined;
  const modes = [{ value: 'rank' as const, label: '平均名次' }, { value: 'games' as const, label: '完成场次' }];
  return <AppShell title="旅程排行" profile={profile.data}>{isMobile ? <GameMobileRankings eyebrow="TICKET TO RIDE LEADERBOARD" title="每一步，拓展你的铁路。" description="以平均名次衡量稳定发挥，越低越好。" modes={modes} mode={mode} onModeChange={setMode} entries={leaderboard.entries.map(entry => ({ id: String(entry.userID), displayName: entry.displayName, avatar: entry.avatar, totalGames: entry.totalGames, metric: entry.avgRank.toFixed(2), metricLabel: '平均名次' }))} currentUserID={String(profile.data?.id ?? '')} renderAvatar={entry => <PlayerAvatar name={entry.displayName} avatar={entry.avatar} size={29} />} state={state} footer={<div ref={sentinel} />} />
    : <div className="tr-community"><header><small>TICKET TO RIDE LEADERBOARD</small><h1>每一步，拓展你的铁路。</h1><p>平均名次越低越好；只统计完整线上对局。</p></header><GameTabs appearance="underline" items={modes} value={mode} onChange={setMode} ariaLabel="排行榜模式" />{state}<section className="tr-ranking-list"><header><span>名次</span><span>旅人</span><span>完成场次</span><span>平均名次</span></header>{leaderboard.entries.map((entry, index) => <article key={entry.userID}><b>{index + 1}</b><span><PlayerAvatar name={entry.displayName} avatar={entry.avatar} />{entry.displayName}</span><span>{entry.totalGames}</span><strong>{entry.avgRank.toFixed(2)}</strong></article>)}{!leaderboard.loading && !leaderboard.error && !leaderboard.entries.length && <div className="tr-empty"><Trophy size={32} /><h3>榜单等待第一份旅程。</h3><p>完成有效对局后，真实成绩会出现在这里。</p></div>}<div ref={sentinel} /></section></div>}</AppShell>;
}
const guideSteps = [
 { tab: '出发', eyebrow: '01 / ALL ABOARD', title: '从一张车票，去远方。', text: '2–5 位旅人，每人 45 节车厢与 4 张火车牌。初始领取 3 张目的地票，至少保留 2 张。', points: ['36 座城市，100 条铁路，经典 30 张目的地票。','你的目的地票全程保密，直到终局。','每手只选择抽牌、修路或领取新票之一。'] },
 { tab: '抽牌', eyebrow: '02 / COLLECT TRAIN CARDS', title: '收集同色牌，积蓄下一程。', text: '通常抽 2 张牌，可从五张明牌或暗牌堆选择。拿第一张后，这手必须完成抽牌。', points: ['明牌机车只能第一张拿取，并占满本手行动。','暗抽到机车仍只算一张。','明牌出现至少三张机车时重新补牌；弃牌可重洗。'] },
 { tab: '修路', eyebrow: '03 / CLAIM A ROUTE', title: '先看费用，再铺下铁路。', text: '支付等于线路长度的同色套组，机车可替代任意牌。选线后可以调整机车数量，确认才扣牌与车厢。', points: ['灰色线路允许任一普通牌色，仍需同色套组。','每手最多修建一段，不要求连接已有铁路。','长度 1 / 2 / 3 / 4 / 5 / 6，得分 1 / 2 / 4 / 7 / 10 / 15。'] },
 { tab: '双线路', eyebrow: '04 / PARALLEL TRACKS', title: '同一方向，也有不同选择。', text: '2–3 人对局，一组双线路全桌只能占领一条；4–5 人可以占领两条，但同一玩家不能占领两条。', points: ['车厢颜色标记玩家归属，与支付牌色无关。','铁路被占领后无法再次修建。','地图与可修建线路列表使用同一组合法选项。'] },
 { tab: '车票', eyebrow: '05 / DESTINATION TICKETS', title: '收好车票，也记住风险。', text: '领取至多 3 张新票后，必须至少保留 1 张。未选票放回牌堆底，已保留的票不能丢弃。', points: ['揭示新票就锁定本手行动，无法取消领取。','只通过你自己的铁路连通票面两城才算完成。','完成加票面分，未完成扣同额分，终局统一计入。'] },
 { tab: '终点', eyebrow: '06 / THE FINAL JOURNEY', title: '最后一程，每个人都再走一次。', text: '玩家行动后只剩 0–2 节车厢时，所有玩家（含触发者）各再行动一次。总分最高者获胜。', points: ['总分 = 线路分 + 完成票分 − 未完成票分 + 最长铁路奖励。','最长连续铁路允许重复经过城市，不重复铁路；并列最长均 +10 分。','同分依次比较完成票数、最长铁路奖励；仍同分则共同获胜。'] },
] as const;
export function Guide() {
  const { isMobile } = useMobileViewport(); const navigate = useNavigate(); const profile = useAsyncResource(getProfile); const guide = useGuideSteps(guideSteps); const step = guide.current;
  const nextLabel = guide.isLast ? '创建房间' : '下一步';
  const advance = () => guide.isLast ? navigate('/game/tickettoride?create=1') : guide.next();
  const hint = '每手只选抽牌、修路或领新票之一；留票后不能丢弃。';
  const detail = <div className="tr-score-table">{[1,2,3,4,5,6].map((n,i) => <span key={n}><b>{n} 节</b><small>{[1,2,4,7,10,15][i]} 分</small></span>)}</div>;
  const official = <a href="https://cdn.svc.asmodee.net/staging-daysofwonder/uploads/2024/07/7201-T2R-Rules-EN-20240423_LOWRES.pdf" target="_blank" rel="noreferrer">官方规则</a>;
  return <AppShell title="玩法指南" profile={profile.data} compactMobileFooter>{isMobile ? <GameMobileGuide visual={<img src={kit} alt="原创旅行票夹" />} facts={[{ icon: <Users />, label: '人数', value: '2–5' }, { icon: <Layers3 />, label: '铁路', value: '45 节' }]} tabs={guideSteps.map((item, index) => ({ value: index, label: item.tab }))} index={guide.index} onSelect={guide.select} eyebrow={step.eyebrow} title={step.title} description={step.text} points={step.points} detail={detail} hint={hint} primaryLabel={nextLabel} onPrimary={advance} secondaryAction={official} />
    : <div className="tr-community tr-guide"><aside><img src={kit} alt="原创旅行票夹" /><h2>旅人的旅人手册</h2><p>同色套组，连接北美。</p></aside><section><GameTabs appearance="underline" items={guideSteps.map((item, index) => ({ value: index, label: item.tab }))} value={guide.index} onChange={guide.select} ariaLabel="玩法章节" /><small>{step.eyebrow}</small><h1>{step.title}</h1><p>{step.text}</p><ol>{step.points.map(point => <li key={point}>{point}</li>)}</ol>{detail}<GameGuideHint>{hint}</GameGuideHint><GameGuideActions><ActionButton variant="primary" onClick={advance}>{nextLabel}<ArrowRight size={17} /></ActionButton>{official}</GameGuideActions></section></div>}</AppShell>;
}
export function My() {
  const { isMobile } = useMobileViewport(); const profile = useAsyncResource(getProfile); const stats = useGameStats('tickettoride'); const history = useGameHistory({ gameType: 'tickettoride', pageSize: 20 }); const logout = useGameLogout();
  const sentinel = useRef<HTMLDivElement>(null); useInfiniteLoad(sentinel, history.hasMore && !history.loading && !history.error, history.loadMore);
  const items = history.games.map(game => { const me = game.players?.find(player => String(player.userID) === String(profile.data?.id)); return { id: String(game.id), title: `#${game.roomID}`, detail: `${me?.isWinner ? '本局获胜' : `第 ${me?.finalRank ?? '—'} 名`} · ${me?.finalScore ?? 0} 分 · ${Math.round(game.durationSeconds / 60)} 分钟`, href: game.endedAt ? `/game/tickettoride/replay/${game.id}` : undefined }; });
  const summary = [{ label: '完成对局', value: stats.data?.totalGames ?? 0 }, { label: '胜场', value: stats.data?.wins ?? 0 }, { label: '平均得分', value: (stats.data?.avgScore ?? 0).toFixed(1) }];
  const empty = history.error ? <Feedback error>旅程日志暂时无法加载。<ActionButton onClick={history.retry}>重试</ActionButton></Feedback> : isMobile ? <Feedback>还没有旅程记录。<Link className="tr-profile-empty-link" to="/game/tickettoride">去铁路开一桌</Link></Feedback> : <div className="tr-empty"><BookOpen size={27} /><h3>第一份旅程，还没开始。</h3><Link to="/game/tickettoride">进入铁路</Link></div>;
  return <AppShell title="我的旅程" profile={profile.data} compactMobileFooter>{profile.loading && !profile.data ? <TicketToRideLoading /> : isMobile ? <GameMobileProfile avatar={<PlayerAvatar name={profile.data?.name || '铁路玩家'} avatar={profile.data?.avatar} size={60} />} eyebrow="YOUR TICKET TO RIDE EXPEDITIONS" name={profile.data?.name || '铁路玩家'} playerID={profile.data?.id ?? ''} email={profile.data?.email} stats={summary} historyTitle="旅程日志" historyItems={items} emptyHistory={empty} historyHasMore={history.hasMore && !history.error} historyLoading={history.loading} onHistoryLoadMore={history.loadMore} isAdmin={hasAdminRole(profile.data)} logoutPending={logout.pending} logoutError={logout.error} onLogout={() => void logout.run()} />
    : <div className="tr-community tr-profile-page"><header><small>YOUR TICKET TO RIDE EXPEDITIONS</small><h1>每一份旅程，都留得住。</h1></header><div className="tr-profile-layout"><section><a href="https://auth.gamebus.online/profile" aria-label="编辑个人资料"><PlayerAvatar name={profile.data?.name || '铁路玩家'} avatar={profile.data?.avatar} size={72} /></a><h2>{profile.data?.name}</h2><p>{profile.data?.email}</p><div className="tr-facts">{summary.map(stat => <span key={stat.label}><b>{stat.value}</b><small>{stat.label}</small></span>)}</div></section><section><h2>旅程日志</h2>{items.length ? items.map(item => <Link className="tr-history-row" key={item.id} to={item.href ?? '/game/tickettoride'}><div><b>{item.title}</b><p>{item.detail}</p></div><span>查看回放<ArrowRight size={16} /></span></Link>) : empty}<div ref={sentinel} /></section></div></div>}</AppShell>;
}
