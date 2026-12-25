import { GameGuideActions, GameGuideHint } from '@/components/GameUI/GameGuideControls';
import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Trophy } from 'lucide-react';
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
import { bird } from '../../components/Artwork';
import { SevenWondersLoading } from '../../components/LoadingState';

const isRankEntry = (entry: RankLeaderboardEntry | { totalGames: number }): entry is RankLeaderboardEntry => 'avgRank' in entry;
export function Rankings() {
  const { isMobile } = useMobileViewport(); const profile = useAsyncResource(getProfile); const [mode, setMode] = useState<'rank' | 'games'>('rank'); const sentinel = useRef<HTMLDivElement>(null);
  const leaderboard = useGameLeaderboard<RankLeaderboardEntry>({ gameType: 'sevenwonders', pageSize: 20, sort: mode === 'rank' ? 'metric' : 'totalGames', isEntry: isRankEntry });
  useInfiniteLoad(sentinel, leaderboard.hasMore && !leaderboard.loading && !leaderboard.error, leaderboard.loadMore);
  const state = leaderboard.error ? <Feedback error>牌桌榜单暂时无法加载。<ActionButton onClick={leaderboard.retry}>重试</ActionButton></Feedback> : leaderboard.loading && !leaderboard.entries.length ? <SevenWondersLoading title="正在整理牌桌榜单。" /> : undefined;
  const modes = [{ value: 'rank' as const, label: '平均名次' }, { value: 'games' as const, label: '完成场次' }];
  return <AppShell title="文明排行" profile={profile.data}>{isMobile ? <GameMobileRankings eyebrow="CIVILIZATION LEADERBOARD" title="每个选择，都留下成绩。" description="以平均名次衡量稳定发挥，越低越好。" modes={modes} mode={mode} onModeChange={setMode} entries={leaderboard.entries.map(entry => ({ id: String(entry.userID), displayName: entry.displayName, avatar: entry.avatar, totalGames: entry.totalGames, metric: entry.avgRank.toFixed(2), metricLabel: '平均名次' }))} currentUserID={String(profile.data?.id ?? '')} renderAvatar={entry => <PlayerAvatar name={entry.displayName} avatar={entry.avatar} size={29} />} state={state} footer={<div ref={sentinel} />} />
    : <div className="sw-community"><header><small>CIVILIZATION LEADERBOARD</small><h1>每个选择，都留下成绩。</h1><p>平均名次越低越好；只统计完整线上对局。</p></header><GameTabs appearance="underline" items={modes} value={mode} onChange={setMode} ariaLabel="排行榜模式" />{state}<section className="sw-ranking-list"><header><span>名次</span><span>领袖</span><span>完成场次</span><span>平均名次</span></header>{leaderboard.entries.map((entry, index) => <article key={entry.userID}><b>{index + 1}</b><span><PlayerAvatar name={entry.displayName} avatar={entry.avatar} />{entry.displayName}</span><span>{entry.totalGames}</span><strong>{entry.avgRank.toFixed(2)}</strong></article>)}{!leaderboard.loading && !leaderboard.error && !leaderboard.entries.length && <div className="sw-empty"><Trophy size={32} /><h3>榜单等待第一份文明。</h3><p>完成有效对局后，真实成绩会出现在这里。</p></div>}<div ref={sentinel} /></section></div>}</AppShell>;
}
const guideSteps = [
 { tab: '起点', eyebrow: '01 / TWO CIVILIZATIONS', title: '两座文明，三个时代。', text: '基础版仅两人。每人起始 7 金币，通过两组奇迹选秀获得四座待建奇迹。', points: ['每组按 1–2–1 分配，第二组交换先选者。','每时代 20 张牌，正反面交错形成重叠牌阵。','原型主题保留，规则与随机准备由服务端处理。'] },
 { tab: '选牌', eyebrow: '02 / CHOOSE A CARD', title: '一张牌，三种用途。', text: '每回合取走一张未被遮盖的牌。先看详情与费用，再确认用途。', points: ['建造：支付费用，获得建筑效果。','弃牌：获得 2 + 自己黄色建筑数的金币。','修建奇迹：时代牌只作地基，仅支付奇迹费用并获得奇迹效果。'] },
 { tab: '资源', eyebrow: '03 / THE BANK', title: '产能可复用，金币要算清。', text: '资源是每回合可用的产能。缺少的资源向银行购买，金币不是交给对手。', points: ['单位价格 = 2 + 对方棕色 / 灰色建筑的同类产量。','贸易优惠将对应资源价格固定为 1 金币；黄色和奇迹产量不增加对方报价。','满足建筑连锁条件时免费建造，城市规划可另获 4 金币。'] },
 { tab: '奇迹', eyebrow: '04 / BUILD WONDERS', title: '四座奇迹，七个机会。', text: '双方总共最多修建七座奇迹。奇迹可能增加军力、产能、金币或额外回合。', points: ['图书馆从三枚未入场标记中选择一枚。','陵墓免费建造弃牌；宙斯与大竞技场摧毁对方指定颜色建筑。','神学让未来奇迹获得额外回合；额外回合不叠加，时代末仍需决定先手。'] },
 { tab: '胜利', eyebrow: '05 / THREE PATHS TO VICTORY', title: '军事、科技与文明。', text: '军事抵达对方首都，或获得六种不同科技符号，立即获胜。否则第三时代结束比较总分。', points: ['相同科技符号配对，领取一枚进步标记。','军事领先 1–2 / 3–5 / 6–8 格分别计 2 / 5 / 10 分；每完整 3 金币计 1 分。','总分包括建筑、奇迹、行会、进步、军事和金币；平局再比蓝色建筑分，仍相同则共享胜利。'] },
];
export function Guide() {
 const { isMobile }=useMobileViewport();const profile=useAsyncResource(getProfile);const navigate=useNavigate();const guide=useGuideSteps(guideSteps);const step=guide.current;
  const nextLabel = guide.isLast ? '创建房间' : '下一步';
  const advance = () => guide.isLast ? navigate('/game/sevenwonders?create=1') : guide.next();
  const hint = '军事或科技可立即获胜；否则第三时代结束比较总分。';
 const official=<a href="https://www.rprod.com/en/games/7-wonders-duel" target="_blank" rel="noreferrer" title="官方规则与辅助表">官方规则<ArrowRight size={15}/></a>;
 return <AppShell title="玩法指南" profile={profile.data}>{isMobile?<GameMobileGuide visual={<img src={bird} alt="原创奇迹建筑"/>} tabs={guideSteps.map((s,i)=>({value:i,label:s.tab}))} facts={[]} index={guide.index} onSelect={guide.select} eyebrow={step.eyebrow} title={step.title} description={step.text} points={step.points} hint={hint} primaryLabel={nextLabel} onPrimary={advance} secondaryAction={official}/>:<div className="sw-community sw-guide"><aside><img src={bird} alt="原创奇迹建筑"/><h2>文明对决入门</h2><p>两座文明，一个时代。</p></aside><section><GameTabs appearance="underline" items={guideSteps.map((s,i)=>({value:i,label:s.tab}))} value={guide.index} onChange={guide.select} ariaLabel="玩法章节"/><small>{step.eyebrow}</small><h1>{step.title}</h1><p>{step.text}</p><ol>{step.points.map(p=><li key={p}>{p}</li>)}</ol><GameGuideHint>{hint}</GameGuideHint><GameGuideActions><ActionButton variant="primary" onClick={advance}>{nextLabel}</ActionButton>{official}</GameGuideActions></section></div>}</AppShell>;
}
export function My() {
  const { isMobile } = useMobileViewport(); const profile = useAsyncResource(getProfile); const stats = useGameStats('sevenwonders'); const history = useGameHistory({ gameType: 'sevenwonders', pageSize: 20 }); const logout = useGameLogout();
  const sentinel = useRef<HTMLDivElement>(null); useInfiniteLoad(sentinel, history.hasMore && !history.loading && !history.error, history.loadMore);
  const items = history.games.map(game => { const me = game.players?.find(player => String(player.userID) === String(profile.data?.id)); return { id: String(game.id), title: `#${game.roomID}`, detail: `${me?.isWinner ? '本局获胜' : `第 ${me?.finalRank ?? '—'} 名`} · ${me?.finalScore ?? 0} 分 · ${Math.round(game.durationSeconds / 60)} 分钟`, href: game.endedAt ? `/game/sevenwonders/replay/${game.id}` : undefined }; });
  const summary = [{ label: '完成对局', value: stats.data?.totalGames ?? 0 }, { label: '胜场', value: stats.data?.wins ?? 0 }, { label: '平均得分', value: (stats.data?.avgScore ?? 0).toFixed(1) }];
  const empty = history.error ? <Feedback error>文明档案暂时无法加载。<ActionButton onClick={history.retry}>重试</ActionButton></Feedback> : isMobile ? <Feedback>还没有文明记录。<Link className="sw-profile-empty-link" to="/game/sevenwonders">去牌桌开一桌</Link></Feedback> : <div className="sw-empty"><BookOpen size={27} /><h3>第一份文明，还没开始。</h3><Link to="/game/sevenwonders">进入牌桌</Link></div>;
  return <AppShell title="我的文明" profile={profile.data} compactMobileFooter>{profile.loading && !profile.data ? <SevenWondersLoading /> : isMobile ? <GameMobileProfile avatar={<PlayerAvatar name={profile.data?.name || '文明玩家'} avatar={profile.data?.avatar} size={60} />} eyebrow="YOUR CIVILIZATION" name={profile.data?.name || '文明玩家'} playerID={profile.data?.id ?? ''} email={profile.data?.email} stats={summary} historyTitle="文明档案" historyItems={items} emptyHistory={empty} historyHasMore={history.hasMore && !history.error} historyLoading={history.loading} onHistoryLoadMore={history.loadMore} isAdmin={hasAdminRole(profile.data)} logoutPending={logout.pending} logoutError={logout.error} onLogout={() => void logout.run()} />
    : <div className="sw-community sw-profile-page"><header><small>YOUR CIVILIZATION</small><h1>每一份文明，都留得住。</h1></header><div className="sw-profile-layout"><section><a href="https://auth.gamebus.online/profile" aria-label="编辑个人资料"><PlayerAvatar name={profile.data?.name || '文明玩家'} avatar={profile.data?.avatar} size={72} /></a><h2>{profile.data?.name}</h2><p>{profile.data?.email}</p><div className="sw-facts">{summary.map(stat => <span key={stat.label}><b>{stat.value}</b><small>{stat.label}</small></span>)}</div></section><section><h2>文明档案</h2>{items.length ? items.map(item => <Link className="sw-history-row" key={item.id} to={item.href ?? '/game/sevenwonders'}><div><b>{item.title}</b><p>{item.detail}</p></div><span>查看回放<ArrowRight size={16} /></span></Link>) : empty}<div ref={sentinel} /></section></div></div>}</AppShell>;
}
