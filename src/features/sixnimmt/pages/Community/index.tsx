import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Clock3, Layers3, Users } from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameGuidePage, GameProfilePage, GameRankingsPage } from '@/components/GameUI/GamePublicPages';

import { Feedback } from '@/components/GameUI/Panel';
import { getProfile, hasAdminRole } from '@/features/game-core/api/auth';
import { useGameHistory } from '@/features/game-core/hooks/useGameHistory';
import { useGameLeaderboard } from '@/features/game-core/hooks/useGameLeaderboard';
import { useGameLogout } from '@/features/game-core/hooks/useGameLogout';
import { useGameStats } from '@/features/game-core/hooks/useGameStats';
import { useGuideSteps } from '@/features/game-core/hooks/useGuideSteps';
import { useInfiniteLoad } from '@/features/game-core/hooks/useInfiniteLoad';

import type { LeaderboardSortDim, SixNimmtLeaderboardEntry } from '@/features/game-core/model/history';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { AppShell, Bull, PlayerAvatar } from '../../components/AppShell';
import { NumberCard } from '../../components/Card';
import { Dialog } from '../../components/Dialog';
import { SixNimmtLoading } from '../../components/LoadingState';
import { bullheads } from '../../model/cards';
import mascot from '../../assets/mascot.webp';

const isRankEntry = (entry: SixNimmtLeaderboardEntry | { totalGames: number }): entry is SixNimmtLeaderboardEntry => 'avgRank' in entry;

export function Rankings() {

  const profile = useAsyncResource(getProfile);
  const [mode, setMode] = useState<'rank' | 'games'>('rank');
  const sentinel = useRef<HTMLDivElement>(null);
  const sort: LeaderboardSortDim = mode === 'games' ? 'totalGames' : 'metric';
  const leaderboard = useGameLeaderboard<SixNimmtLeaderboardEntry>({ gameType: 'sixnimmt', pageSize: 20, sort, isEntry: isRankEntry });
  useInfiniteLoad(sentinel, leaderboard.entries.length > 0 && leaderboard.hasMore && !leaderboard.loading && !leaderboard.error, leaderboard.loadMore);


{
    return <AppShell title="牛头排行" profile={profile.data}>
      <GameRankingsPage eyebrow="6 NIMMT! LEADERBOARD"
        title="牧场稳手榜"
        description="用平均名次衡量稳定发挥，也记录每一场完整的经典 66 分赛。"
        modes={[
          { value: 'rank', label: '平均名次' },
          { value: 'games', label: '完成场次' },
        ]}
        mode={mode} onModeChange={setMode}
        entries={leaderboard.entries.map(entry => ({
          id: String(entry.userID),
          displayName: entry.displayName,
          avatar: entry.avatar,
          totalGames: entry.totalGames,
          metric: entry.avgRank.toFixed(2),
          metricLabel: '平均名次',
        }))}
        currentUserID={String(profile.data?.id ?? '')}
        renderAvatar={entry => <PlayerAvatar name={entry.displayName} avatar={entry.avatar} size={29} />}
        state={<>{leaderboard.loading && !leaderboard.entries.length
          && <SixNimmtLoading title="正在整理牧场榜单。"
            description="同步最新完成对局" />}
          {leaderboard.error && !leaderboard.entries.length
            && <Feedback error>{leaderboard.error}
              <ActionButton onClick={leaderboard.retry}>重试</ActionButton>
            </Feedback>}</>}
        footer={<div ref={sentinel} className="sn-infinite">
          {leaderboard.loading && !!leaderboard.entries.length && '继续加载中…'}
          {!leaderboard.loading && !leaderboard.hasMore
            && !!leaderboard.entries.length && '已经到底了'}
        </div>}
      />
    </AppShell>;
  }
}

const guideSteps = [
  { tab: '同时出牌', eyebrow: '01 / CHOOSE TOGETHER', title: '一人一张，同时亮相。', text: '每局每人获得 10 张手牌。每轮所有人暗选一张并锁定；全部锁定后由服务端一起公开。', points: ['公开牌从数字最小的开始处理。', '最后一位锁定后立即进入结算，不能再撤回。', '其他玩家锁定前看不到你的牌。'] },
  { tab: '如何入列', eyebrow: '02 / THE CLOSEST TAIL', title: '不是随便一行，是最接近的一行。', text: '一张牌只能进入行尾小于自己的牌列，并选择行尾数字最大、也就是正差最小的那一行。', points: ['每处理一张，后续牌都基于新牌桌重新计算。', '当前入列预览不能预测对手的牌。', '正常入列不能由玩家自由拖动。'] },
  { tab: '收牛', eyebrow: '03 / TAKE THE ROW', title: '挤满了，或太小了，都要收牛。', text: '每行最多 5 张。成为第六张时收走原五张；若牌小于全部行尾，则自己选择一行收走。', points: ['第六张不计入收牌，它成为新的行首。', '小牌收行后，同样用自己打出的牌开始新行。', '选择收行固定 60 秒，超时取牛头最少的一行。'] },
  { tab: '计分', eyebrow: '04 / COUNT THE BULLS', title: '牌上的牛头，才是你的罚分。', text: '普通牌 1 牛头，尾数 5 为 2，10 的倍数为 3，11 的倍数为 5，55 单独计 7。', points: ['55 是特例，不叠加为 12 牛头。', '牌面数字决定位置，牛头决定代价。', '只统计收取的牌，不统计自己打出的牌。'] },
  { tab: '胜负', eyebrow: '05 / SIXTY-SIX', title: '每局十张，牛头越少越好。', text: '完整 10 轮后结算本局。若有人累计达到或超过 66，累计牛头最少者赢得整场。', points: ['66 分不会在局中提前终止。', '无人达到 66 时重新洗牌并继续下一局。', '最低总分相同则并列获胜。'] },
] as const;

export function Guide() {

  const navigate = useNavigate();
  const profile = useAsyncResource(getProfile);
  const guide = useGuideSteps(guideSteps);
  const step = guide.current;
  const detail = <>
    {guide.index === 1 && <div className="sn-guide-rows">
      {[23, 44, 64, 90].map((tail, index) => <span key={tail}
        className={tail === 64 ? 'right' : ''}>
        <b>{String.fromCharCode(65 + index)} 行</b>
        <NumberCard value={tail} compact />
        <small>{tail < 68 ? `与 68 差 ${68 - tail}` : '不能进入'}</small>
        {tail === 64 && <Check size={14} />}
      </span>)}</div>}
    {guide.index === 2 && <div className="sn-guide-sixth">
      {[30, 35, 39, 41, 44].map(value =>
        <NumberCard key={value} value={value} compact />)}
      <ArrowRight size={20} /><NumberCard value={46} compact />
      <span><Bull size={20} /><b>收走前五张</b></span>
    </div>}
    {guide.index === 3 && <div className="sn-point-guide">
      {[23, 25, 30, 44, 55].map(value => <span key={value}>
        <NumberCard value={value} /><b>{bullheads(value)} 牛头</b>
      </span>)}</div>}
  </>;

{
    return <AppShell title="玩法指南" profile={profile.data} compactMobileFooter>
      <GameGuidePage
        visual={<img src={mascot} alt="抱着数字牌的小牛" />}
        facts={[
          { icon: <Users />, value: '2–10', label: '人' },
          { icon: <Clock3 />, value: '约 20', label: '分钟' },
          { icon: <Layers3 />, value: '104', label: '张牌' },
        ]}
        tabs={guideSteps.map((item, index) => ({
          value: index,
          label: `${String(index + 1).padStart(2, '0')} ${item.tab}`,
        }))}
        index={guide.index} onSelect={guide.select}
        eyebrow={step.eyebrow}
        title={step.title} description={step.text}
        points={step.points}
        detail={detail}
        hint="随机、时限、合法操作与最终计分都以服务端权威状态为准。"
        primaryLabel={guide.isLast ? '创建房间' : '下一章'}
        onPrimary={() => guide.isLast ? navigate('/game/sixnimmt') : guide.next()}
      />
    </AppShell>;
  }
}

export function My() {

  const profile = useAsyncResource(getProfile);
  const stats = useGameStats('sixnimmt');
  const history = useGameHistory({ gameType: 'sixnimmt', pageSize: 20 });
  const logout = useGameLogout();
  const [panel, setPanel] = useState<'logout'>();
  const handleLogout = useCallback(async () => { await logout.run(); }, [logout]);
  const loading = profile.loading && !profile.data || stats.loading && !stats.data || history.loading && !history.games.length;

{
    const historyItems = history.games.map(game => {
      const me = game.players?.find(player =>
        String(player.userID) === String(profile.data?.id));
      return {
        id: String(game.id),
        title: game.roomID,
        detail: `${me?.isWinner ? '本场获胜' : `最终第 ${me?.finalRank ?? '—'} 名`
        } · ${me?.finalScore ?? 0} 牛头 · ${
          Math.max(0, Math.round(game.durationSeconds / 60))} 分钟`,
        accessory: game.endedAt ? '回放' : '进行中',
        href: game.endedAt ? `/game/sixnimmt/replay/${game.id}` : undefined,
      };
    });
    return <AppShell title="我的牌局" profile={profile.data} compactMobileFooter>
      {loading
        ? <SixNimmtLoading title="正在整理你的牧场档案。"
          description="同步身份、战绩与历史对局" />
        : <GameProfilePage
          avatar={<PlayerAvatar name={profile.data?.name || '牧场玩家'}
            avatar={profile.data?.avatar} size={60} />}
          eyebrow="ONLINE HERD KEEPER"
          name={profile.data?.name || '牧场玩家'}
          playerID={profile.data?.id ?? '—'}
          email={profile.data?.email}
          stats={[
            { label: '完成对局', value: stats.data?.totalGames ?? 0 },
            { label: '胜场', value: stats.data?.wins ?? 0 },
            { label: '平均牛头', value: (stats.data?.avgScore ?? 0).toFixed(1) },
          ]}
          historyTitle="牌局档案"
          historyItems={historyItems}
          historyHasMore={history.hasMore && !history.error}
          historyLoading={history.loading}
          onHistoryLoadMore={history.loadMore}
          emptyHistory={<Feedback>第一桌故事，还没开始。
            <Link to="/game/sixnimmt">进入大厅</Link>
          </Feedback>}
          isAdmin={hasAdminRole(profile.data)}
          logoutPending={logout.pending} logoutError={logout.error}
          onLogout={() => setPanel('logout')}
         historyError={history.error} onHistoryRetry={history.retry} />}
      {panel === 'logout' && <Dialog title="离开当前账号？"
        eyebrow="SIGN OUT" onClose={() => setPanel(undefined)}
        footer={<><ActionButton onClick={() => setPanel(undefined)}>取消</ActionButton>
          <ActionButton variant="danger" pending={logout.pending}
            onClick={handleLogout}>退出登录</ActionButton></>}>
        <p>退出不会删除线上战绩与历史回放，下次登录后仍可查看。</p>
      </Dialog>}
    </AppShell>;
  }
}
