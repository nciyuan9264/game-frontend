import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Users, Gem } from 'lucide-react';
import { GameGuidePage, GameProfilePage, GameRankingsPage } from '@/components/GameUI/GamePublicPages';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { Feedback } from '@/components/GameUI/Panel';
import { getProfile, hasAdminRole } from '@/features/game-core/api/auth';
import { useGameHistory } from '@/features/game-core/hooks/useGameHistory';
import { useGameLeaderboard } from '@/features/game-core/hooks/useGameLeaderboard';
import { useGameStats } from '@/features/game-core/hooks/useGameStats';
import { useGameLogout } from '@/features/game-core/hooks/useGameLogout';
import { useGuideSteps } from '@/features/game-core/hooks/useGuideSteps';
import { useInfiniteLoad } from '@/features/game-core/hooks/useInfiniteLoad';
import type { RankLeaderboardEntry } from '@/features/game-core/model/history';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { Shell, Avatar, Loading } from '../components/Shell';
import miner from '../assets/characters/miner.png';
const steps = [{ tab: '下钩', title: '瞄准了，就下钩。', description: '所有矿友同时挖矿，每人一只自动摆动的钩子。放钩后抓到物品会自动拉回，回到井口才入账。', points: ['点击下钩，PC也可按空格或方向下键。', '绳索互不碰撞，物品先到先得。', '矿场可局部拖动、放大和定位自己的钩子。'] }, { tab: '胜负', title: '现金累计，目标逐回合提高。', description: '合作1–8人，汇总各自现金达标；对抗2–8人，每人都需达到本回合目标，未达标永久出局。', points: ['仅剩一名对抗玩家时结束；回合上限结束后比较财富。', '回合结束时尚未拉回的物品不计入现金。', '每回合刷新矿图，玩家机位固定；支持AI矿友。'] }, { tab: '道具', title: '五种经典道具，每回合各限购一个。', description: '回合间商店购买会扣除现金，也会影响下一回合达标。炸药是即时消耗品，其余道具在下一回合生效。', points: ['炸药放弃自己钩上的物品；PC方向上键或炸药按钮。', '力量药水加快回收，幸运草改善神秘袋奖励。', '石头收藏书让石头价值翻三倍，抛光剂提高钻石价值。'] }, { tab: '联机', title: '和矿友进入同一张矿图。', description: '房主创建房间、选择合作或对抗，邀请朋友或添加AI。全员准备后开局，服务端裁定抓取和收入。', points: ['断线后计时继续，重新进入原房间链接可恢复。', '准备房中可释放非房主席位，局中不可新增玩家。', '合作共用团队资金购买道具，道具由购买者使用；剩余团队资金用于达标。'] }];
export function Guide() {
    const navigate = useNavigate(), profile = useAsyncResource(getProfile);
    const guide = useGuideSteps(steps), step = guide.current;
    return <Shell title="采矿手册" profile={profile.data}>
        <GameGuidePage visual={<img src={miner} alt="经典矿工"/>}
            facts={[{ icon: <Users />, value: '1–8', label: '位矿友' }, { icon: <Gem />, value: '五种', label: '经典道具' }]}
            tabs={steps.map((s, i) => ({ value: i, label: s.tab }))}
            index={guide.index} onSelect={guide.select} title={step.title}
            description={step.description} points={step.points}
            hint="现金和抓取结果以服务端为准。"
            primaryLabel={guide.isLast ? '进入矿友营地' : '下一步'}
            onPrimary={() => guide.isLast ? navigate('/game/goldminer') : guide.next()}/>
    </Shell>;
}
const rankEntry = (v: RankLeaderboardEntry | {
    totalGames: number;
}): v is RankLeaderboardEntry => 'avgRank' in v;
export function Rankings() { const profile = useAsyncResource(getProfile), [mode, setMode] = useState<'rank' | 'games'>('rank'), sentinel = useRef<HTMLDivElement>(null); const board = useGameLeaderboard<RankLeaderboardEntry>({ gameType: 'goldminer', pageSize: 20, sort: mode === 'rank' ? 'metric' : 'totalGames', isEntry: rankEntry }); useInfiniteLoad(sentinel, board.hasMore && !board.loading && !board.error, board.loadMore); return <Shell title="矿场排行" profile={profile.data}><GameRankingsPage eyebrow="MINER LEADERBOARD" title="矿友的采矿成绩" description="平均名次越低越好，成绩来自已结束对局。" modes={[{ value: 'rank', label: '平均名次' }, { value: 'games', label: '完成场次' }]} mode={mode} onModeChange={setMode} entries={board.entries.map(e => ({ id: String(e.userID), displayName: e.displayName, avatar: e.avatar, totalGames: e.totalGames, metric: e.avgRank.toFixed(2), metricLabel: '平均名次' }))} currentUserID={String(profile.data?.id ?? '')} renderAvatar={e => <Avatar name={e.displayName} avatar={e.avatar}/>} state={board.error ? <Feedback error>矿场排行暂时无法加载。<ActionButton onClick={board.retry}>重试</ActionButton></Feedback> : board.loading && !board.entries.length ? <Loading /> : undefined} footer={<div ref={sentinel}/>}/></Shell>; }
export function My() { const profile = useAsyncResource(getProfile), stats = useGameStats('goldminer'), history = useGameHistory({ gameType: 'goldminer', pageSize: 20 }), logout = useGameLogout(); return <Shell title="我的采矿" profile={profile.data}>{profile.loading && !profile.data ? <Loading /> : <GameProfilePage avatar={<Avatar name={profile.data?.name ?? '矿友'} avatar={profile.data?.avatar} size={60}/>} name={profile.data?.name ?? '矿友'} playerID={profile.data?.id ?? ''} email={profile.data?.email} stats={[{ label: '完成对局', value: stats.data?.totalGames ?? 0 }, { label: '胜场', value: stats.data?.wins ?? 0 }, { label: '平均现金', value: (stats.data?.avgScore ?? 0).toFixed(0) }]} historyItems={history.games.map(g => { const me = g.players?.find(p => String(p.userID) === String(profile.data?.id)); return { id: String(g.id), title: `矿场 #${g.roomID}`, detail: `${me?.isWinner ? '获胜' : '已结束'} · 现金 $${me?.finalMoney ?? me?.finalScore ?? 0}`, href: g.endedAt ? `/game/goldminer/replay/${g.id}` : undefined }; })} emptyHistory={<Link to="/game/goldminer">还没有采矿记录，去矿场开一局</Link>} historyHasMore={history.hasMore && !history.error} historyLoading={history.loading} onHistoryLoadMore={history.loadMore} historyError={history.error} onHistoryRetry={history.retry} isAdmin={hasAdminRole(profile.data)} logoutVisibility="admin-only" logoutPending={logout.pending} logoutError={logout.error} onLogout={() => void logout.run()}/>}</Shell>; }
