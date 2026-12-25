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
import { bird, Tile } from '../../components/Artwork';
import { CatanLoading } from '../../components/LoadingState';

const isRankEntry = (entry: RankLeaderboardEntry | { totalGames: number }): entry is RankLeaderboardEntry => 'avgRank' in entry;
export function Rankings() {
  const { isMobile } = useMobileViewport(); const profile = useAsyncResource(getProfile); const [mode, setMode] = useState<'rank' | 'games'>('rank'); const sentinel = useRef<HTMLDivElement>(null);
  const leaderboard = useGameLeaderboard<RankLeaderboardEntry>({ gameType: 'catan', pageSize: 20, sort: mode === 'rank' ? 'metric' : 'totalGames', isEntry: isRankEntry });
  useInfiniteLoad(sentinel, leaderboard.hasMore && !leaderboard.loading && !leaderboard.error, leaderboard.loadMore);
  const state = leaderboard.error ? <Feedback error>海岛榜单暂时无法加载。<ActionButton onClick={leaderboard.retry}>重试</ActionButton></Feedback> : leaderboard.loading && !leaderboard.entries.length ? <CatanLoading title="正在整理海岛榜单。" /> : undefined;
  const modes = [{ value: 'rank' as const, label: '平均名次' }, { value: 'games' as const, label: '完成场次' }];
  return <AppShell title="远征排行" profile={profile.data}>{isMobile ? <GameMobileRankings eyebrow="CATAN LEADERBOARD" title="每一步，拓展你的海岛。" description="以平均名次衡量稳定发挥，越低越好。" modes={modes} mode={mode} onModeChange={setMode} entries={leaderboard.entries.map(entry => ({ id: String(entry.userID), displayName: entry.displayName, avatar: entry.avatar, totalGames: entry.totalGames, metric: entry.avgRank.toFixed(2), metricLabel: '平均名次' }))} currentUserID={String(profile.data?.id ?? '')} renderAvatar={entry => <PlayerAvatar name={entry.displayName} avatar={entry.avatar} size={29} />} state={state} footer={<div ref={sentinel} />} />
    : <div className="ct-community"><header><small>CATAN LEADERBOARD</small><h1>每一步，拓展你的海岛。</h1><p>平均名次越低越好；只统计完整线上对局。</p></header><GameTabs appearance="underline" items={modes} value={mode} onChange={setMode} ariaLabel="排行榜模式" />{state}<section className="ct-ranking-list"><header><span>名次</span><span>船员</span><span>完成场次</span><span>平均名次</span></header>{leaderboard.entries.map((entry, index) => <article key={entry.userID}><b>{index + 1}</b><span><PlayerAvatar name={entry.displayName} avatar={entry.avatar} />{entry.displayName}</span><span>{entry.totalGames}</span><strong>{entry.avgRank.toFixed(2)}</strong></article>)}{!leaderboard.loading && !leaderboard.error && !leaderboard.entries.length && <div className="ct-empty"><Trophy size={32} /><h3>榜单等待第一份远征。</h3><p>完成有效对局后，真实成绩会出现在这里。</p></div>}<div ref={sentinel} /></section></div>}</AppShell>;
}
const guideSteps = [
  { tab: '登岛', eyebrow: '01 / SET SAIL', title: '从两座村庄，开始远征。', text: '3–4 位船员先顺序、再反向放置村庄和相连道路。只有第二座起始村庄领取相邻地形的资源。', points: ['19 块地形，五种资源，沙漠不产出。', '村庄之间至少隔一个交叉点。', '地图选点和候选按钮对应同一组合法位置。'] },
  { tab: '产出', eyebrow: '02 / ROLL & GATHER', title: '掷骰，让海岛醒来。', text: '两颗骰子的点数决定产出地形：村庄领取一张、城市领取两张。强盗所在的地形不产出。', points: ['数字下的圆点表示概率，不是资源张数。', '6 和 8 出现概率最高。', '银行资源有限，产出不足由服务端按规则处理。'] },
  { tab: '建设', eyebrow: '03 / BUILD YOUR ISLAND', title: '把资源，变成你的海岛。', text: '道路连接本方网络，村庄连接本方道路并满足间距，城市升级自己的村庄。选点后先看费用，再确认建设。', points: ['道路：木材 1、砖块 1。村庄再加羊毛 1、麦子 1。', '城市：麦子 2、矿石 3，升级净增 1 分。', '每位玩家最多道路 15、村庄 5、城市 4。'] },
  { tab: '交易', eyebrow: '04 / TRADE & CONNECT', title: '交换资源，也交换下一步。', text: '当前回合玩家可以与同桌交易。报价和接受不扣资源，发起者选择一位回应者并确认，才会真正成交。', points: ['银行 4:1，通用港口 3:1，专用港口 2:1。', '港口对应交叉点上的本人建筑，才提供资格。', '交易和建设可以交替进行；结束回合使报价失效。'] },
  { tab: '强盗', eyebrow: '05 / FACE THE ROBBER', title: '遇见强盗，也别慌。', text: '掷出 7 时，所有资源超过 7 张的玩家先弃一半，向下取整。随后当前玩家移动强盗，并随机偷取一位相邻对手的资源。', points: ['15 张资源需要弃掉 7 张；发展卡不计入。', '只能选择有资源的相邻对手，不能指定偷取哪种资源。', '骑士直接移动强盗，不触发弃牌。'] },
  { tab: '发展卡', eyebrow: '06 / LEAVE A HIDDEN LINE', title: '给手里，留一条暗线。', text: '用羊毛 1、麦子 1、矿石 1 购买发展卡。每回合最多打出一张旧行动卡，可以在掷骰前使用。', points: ['骑士移动强盗；修路免费修最多两条合法道路。', '丰收取两张资源，可相同；垄断取得对手的一种资源。', '新行动卡下回合可用；胜利点秘密计分，不作为行动卡打出。'] },
  { tab: '获胜', eyebrow: '07 / BECOME THE ISLANDER', title: '在你的回合，赢得海岛。', text: '村庄 1 分，城市 2 分；最长道路和最大骑士团各 2 分，秘密胜利点也计入本人总分。在自己的回合达到 10 分获胜。', points: ['最长道路至少 5 条连续道路，分叉和对手建筑会影响计算。', '最大骑士团至少 3 张已打出的骑士，平手保留原持有者。', '真实战绩与公开回放由服务端保存，可在“我的”查看。'] },
] as const;
export function Guide() {
  const { isMobile } = useMobileViewport(); const navigate = useNavigate(); const profile = useAsyncResource(getProfile); const guide = useGuideSteps(guideSteps); const step = guide.current;
  const nextLabel = guide.isLast ? '创建房间' : '下一步';
  const advance = () => guide.isLast ? navigate('/game/catan?create=1') : guide.next();
  const hint = '建造先预览再确认；在自己的回合达到 10 分获胜。';
  const detail = <div className="ct-guide-tiles">{[0, 1, 2, 3, 4].map(color => <Tile color={color} key={color} label />)}</div>;
  const official = <a href="https://www.catan.com/understand-catan/game-rules" target="_blank" rel="noreferrer">官方规则</a>;
  return <AppShell title="玩法指南" profile={profile.data} compactMobileFooter>{isMobile ? <GameMobileGuide visual={<img src={bird} alt="原创海岛向导" />} facts={[{ icon: <Users />, label: '人数', value: '3–4' }, { icon: <Layers3 />, label: '海岛', value: '10 分' }]} tabs={guideSteps.map((item, index) => ({ value: index, label: item.tab }))} index={guide.index} onSelect={guide.select} eyebrow={step.eyebrow} title={step.title} description={step.text} points={step.points} detail={detail} hint={hint} primaryLabel={nextLabel} onPrimary={advance} secondaryAction={official} />
    : <div className="ct-community ct-guide"><aside><img src={bird} alt="原创海岛向导" /><h2>船员的航海手册</h2><p>五种资源，一座海岛。</p></aside><section><GameTabs appearance="underline" items={guideSteps.map((item, index) => ({ value: index, label: item.tab }))} value={guide.index} onChange={guide.select} ariaLabel="玩法章节" /><small>{step.eyebrow}</small><h1>{step.title}</h1><p>{step.text}</p><ol>{step.points.map(point => <li key={point}>{point}</li>)}</ol>{detail}<GameGuideHint>{hint}</GameGuideHint><GameGuideActions><ActionButton variant="primary" onClick={advance}>{nextLabel}<ArrowRight size={17} /></ActionButton>{official}</GameGuideActions></section></div>}</AppShell>;
}
export function My() {
  const { isMobile } = useMobileViewport(); const profile = useAsyncResource(getProfile); const stats = useGameStats('catan'); const history = useGameHistory({ gameType: 'catan', pageSize: 20 }); const logout = useGameLogout();
  const sentinel = useRef<HTMLDivElement>(null); useInfiniteLoad(sentinel, history.hasMore && !history.loading && !history.error, history.loadMore);
  const items = history.games.map(game => { const me = game.players?.find(player => String(player.userID) === String(profile.data?.id)); return { id: String(game.id), title: `#${game.roomID}`, detail: `${me?.isWinner ? '本局获胜' : `第 ${me?.finalRank ?? '—'} 名`} · ${me?.finalScore ?? 0} 分 · ${Math.round(game.durationSeconds / 60)} 分钟`, href: game.endedAt ? `/game/catan/replay/${game.id}` : undefined }; });
  const summary = [{ label: '完成对局', value: stats.data?.totalGames ?? 0 }, { label: '胜场', value: stats.data?.wins ?? 0 }, { label: '平均得分', value: (stats.data?.avgScore ?? 0).toFixed(1) }];
  const empty = history.error ? <Feedback error>远征日志暂时无法加载。<ActionButton onClick={history.retry}>重试</ActionButton></Feedback> : isMobile ? <Feedback>还没有远征记录。<Link className="ct-profile-empty-link" to="/game/catan">去海岛开一桌</Link></Feedback> : <div className="ct-empty"><BookOpen size={27} /><h3>第一份远征，还没开始。</h3><Link to="/game/catan">进入海岛</Link></div>;
  return <AppShell title="我的远征" profile={profile.data} compactMobileFooter>{profile.loading && !profile.data ? <CatanLoading /> : isMobile ? <GameMobileProfile avatar={<PlayerAvatar name={profile.data?.name || '海岛玩家'} avatar={profile.data?.avatar} size={60} />} eyebrow="YOUR CATAN EXPEDITIONS" name={profile.data?.name || '海岛玩家'} playerID={profile.data?.id ?? ''} email={profile.data?.email} stats={summary} historyTitle="远征日志" historyItems={items} emptyHistory={empty} historyHasMore={history.hasMore && !history.error} historyLoading={history.loading} onHistoryLoadMore={history.loadMore} isAdmin={hasAdminRole(profile.data)} logoutPending={logout.pending} logoutError={logout.error} onLogout={() => void logout.run()} />
    : <div className="ct-community ct-profile-page"><header><small>YOUR CATAN EXPEDITIONS</small><h1>每一份远征，都留得住。</h1></header><div className="ct-profile-layout"><section><a href="https://auth.gamebus.online/profile" aria-label="编辑个人资料"><PlayerAvatar name={profile.data?.name || '海岛玩家'} avatar={profile.data?.avatar} size={72} /></a><h2>{profile.data?.name}</h2><p>{profile.data?.email}</p><div className="ct-facts">{summary.map(stat => <span key={stat.label}><b>{stat.value}</b><small>{stat.label}</small></span>)}</div></section><section><h2>远征日志</h2>{items.length ? items.map(item => <Link className="ct-history-row" key={item.id} to={item.href ?? '/game/catan'}><div><b>{item.title}</b><p>{item.detail}</p></div><span>查看回放<ArrowRight size={16} /></span></Link>) : empty}<div ref={sentinel} /></section></div></div>}</AppShell>;
}
