import { useCallback, useRef, useState, type RefObject } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Clock, Users } from 'lucide-react';

import { type GameMobileHistoryItem } from '@/components/GameUI/GamePublicMobile';
import { GameGuidePage, GameProfilePage, GameRankingsPage } from '@/components/GameUI/GamePublicPages';
import { getProfile, hasAdminRole } from '@/features/game-core/api/auth';
import { useGameHistory } from '@/features/game-core/hooks/useGameHistory';
import { useGameLeaderboard } from '@/features/game-core/hooks/useGameLeaderboard';
import { useGameLogout } from '@/features/game-core/hooks/useGameLogout';
import { useGameStats } from '@/features/game-core/hooks/useGameStats';
import { useGuideSteps } from '@/features/game-core/hooks/useGuideSteps';
import { useInfiniteLoad } from '@/features/game-core/hooks/useInfiniteLoad';

import { AppShell, PlayerAvatar } from '../../components/AppShell';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { Feedback } from '@/components/GameUI/Panel';
import { AcquireLoading } from '../../components/LoadingState';
import { StockPrices } from '../../dialogs/StockPrices';
import { useAcquireResource } from '../../hooks/useAcquireResource';
import { money } from '../../model/session';
import tableArt from '../../assets/table-art.webp';
import styles from './index.module.less';
import type { LeaderboardSortDim } from '@/features/game-core/model/history';

const RANKING_PAGE_SIZE = 8;
const HISTORY_PAGE_SIZE = 20;
const guideSteps = [
  {
    tab: '开始',
    title: '先建一张桌，再造一座城。',
    text: '2–6 位合伙人各自获得 $6,000 起始资金和 6 块地。每个回合依次完成落地、公司处理与买股。',
    points: [
      '从手牌选择一块地，先预览它在棋盘上的位置。',
      '确认落地后，根据相邻地块建立、扩张或合并公司。',
      '每回合最多购买 3 股，也可以选择不买。',
    ],
  },
  {
    tab: '建造',
    title: '让一块地，成为一家公司的起点。',
    text: '相邻的独立地块可以成立公司。创始人在库存允许时获得 1 股奖励；公司规模增长，股价随之变化。',
    points: [
      '七家公司使用固定颜色和标识，不只依赖颜色识别。',
      '尚未成立的公司不能直接买股。',
      '公司达到 11 块地后进入安全状态，不能被吞并。',
    ],
  },
  {
    tab: '并购',
    title: '合并，不只是把颜色连起来。',
    text: '规模更大的公司继续存在；规模相同时由当前玩家选择。被并公司的股东先结算奖励，再处理手中股票。',
    points: [
      '卖出：按合并时锁定的股价换取现金。',
      '兑换：每 2 股旧公司股票换 1 股存续公司股票。',
      '保留：剩余股票可以等待公司再次成立。',
    ],
  },
  {
    tab: '结束',
    title: '一城落定，看看谁的眼光更远。',
    text: '达到终局条件后，全体真人玩家可以共同决定是否结束；一致同意后，在当前玩家完整结束本回合时结算。',
    points: [
      '任一公司达到至少 41 块地时，可以提议结束对局。',
      '七家公司全部成立且每家至少有 11 块地时，可以提议结束对局。',
      '棋盘全部铺满时会强制结算；终局资产为现金与股票价值之和。',
    ],
  },
] as const;
function Status({ resource, showLoading = true }: { resource: { loading: boolean; error: string; retry: () => void }; showLoading?: boolean }) {
  return <>{showLoading && resource.loading && <AcquireLoading compact title="正在整理城市档案。" description="正在同步最新对局数据" status="正在读取在线记录" />}
    {resource.error && <Feedback error>{resource.error}<ActionButton onClick={resource.retry}>重试</ActionButton></Feedback>}</>;
}
function InfiniteFooter({ loading, error, hasMore, retry, anchorRef }: {
  loading: boolean;
  error: string;
  hasMore: boolean;
  retry: () => void;
  anchorRef: RefObject<HTMLDivElement>;
}) {
  return <div ref={anchorRef} className={styles.infiniteFooter}>
    {loading && <span>继续加载中...</span>}
    {!loading && error && <><span>加载失败</span><ActionButton variant="quiet" onClick={retry}>重试</ActionButton></>}
    {!loading && !error && !hasMore && <span>已经到底了</span>}
  </div>;
}

export function Rankings() {

  const profile = useAcquireResource(getProfile);
  const [mode, setMode] = useState<'score' | 'games'>('score');
  const sentinelRef = useRef<HTMLDivElement>(null);
  const rankingSort: LeaderboardSortDim = mode === 'games' ? 'totalGames' : 'metric';
  const {
    entries,
    loading,
    error,
    hasMore,
    loadMore,
    retry,
  } = useGameLeaderboard({
    gameType: 'acquire',
    pageSize: RANKING_PAGE_SIZE,
    sort: rankingSort,
  });
  useInfiniteLoad(sentinelRef, entries.length > 0 && hasMore && !loading && !error, loadMore);
  const sorted = entries;


{
    return <AppShell title="排行榜" profile={profile.data}>
      <GameRankingsPage eyebrow="ACQUIRE LEADERBOARD"
        title="城市合伙人榜"
        description="用平均名次衡量稳定发挥，也记录每一张完成的桌。"
        modes={[{ value: 'score', label: '战绩榜' }, { value: 'games', label: '场次榜' }]}
        mode={mode} onModeChange={setMode}
        entries={sorted.map(entry => ({
          id: String(entry.userID),
          displayName: entry.displayName,
          avatar: entry.avatar,
          totalGames: entry.totalGames,
          metric: 'avgRank' in entry ? entry.avgRank.toFixed(2) : '—',
          metricLabel: '平均名次',
        }))}
        currentUserID={String(profile.data?.id ?? '')}
        renderAvatar={entry => <PlayerAvatar name={entry.displayName} avatar={entry.avatar} size={29} />}
        state={<Status resource={{
          loading: loading && !entries.length,
          error: error && !entries.length ? error : '',
          retry,
        }} />}
        footer={!!entries.length && <InfiniteFooter loading={loading}
          error={error} hasMore={hasMore} retry={retry}
          anchorRef={sentinelRef} />}
      />
    </AppShell>;
  }
}
export function My() {

  const profile = useAcquireResource(getProfile);
  const stats = useGameStats('acquire');

const { games, loading: historyLoading, error: historyError, hasMore, loadMore: loadNextHistoryPage , retry: retryProfileHistory} = useGameHistory({ gameType: 'acquire', pageSize: HISTORY_PAGE_SIZE });
  const logoutAction = useGameLogout();
  const sentinelRef = useRef<HTMLDivElement>(null);
  const handleLogout = useCallback(async () => {
    if (!window.confirm('确定要退出登录吗？')) return;
    await logoutAction.run();
  }, [logoutAction]);
  useInfiniteLoad(sentinelRef, games.length > 0 && hasMore && !historyLoading && !historyError, loadNextHistoryPage);
  const loading = profile.loading && !profile.data || stats.loading && !stats.data || historyLoading && !games.length;

{
    const historyItems: GameMobileHistoryItem[] = games.map(game => {
      const me = game.players?.find(player =>
        player.userID != null
        && String(player.userID) === String(profile.data?.id));
      return {
        id: String(game.id),
        title: game.roomID,
        detail: <>{me?.isWinner ? '本局获胜 · ' : ''}
          {me?.finalScore != null ? `${money(me.finalScore)} · ` : ''}
          时长 {Math.max(0, Math.round(game.durationSeconds / 60))} 分钟</>,
        accessory: game.endedAt ? '回放' : '进行中',
        href: game.endedAt ? `/game/acquire/replay/${game.id}` : undefined,
      };
    });
    return <AppShell title="玩家档案" profile={profile.data} compactMobileFooter>
      {loading ? <AcquireLoading title="正在整理你的城市档案。"
        description="正在同步身份、战绩与对局记录" status="正在读取玩家资料" />
        : <GameProfilePage
          avatar={<PlayerAvatar name={profile.data?.name ?? '玩家'}
            avatar={profile.data?.avatar} size={60} />}
          eyebrow="THE CITY PARTNER"
          name={profile.data?.name ?? '玩家'}
          playerID={profile.data?.id ?? '—'}
          email={profile.data?.email}
          stats={[
            { label: '对局', value: stats.data?.totalGames ?? 0 },
            { label: '胜场', value: stats.data?.wins ?? 0 },
            { label: '平均资产', value: money(Math.round(stats.data?.avgScore ?? 0)) },
          ]}
          historyTitle="对局记录"
          historyItems={historyItems}
          historyHasMore={hasMore && !historyError}
          historyLoading={historyLoading}
          onHistoryLoadMore={loadNextHistoryPage}
          emptyHistory={<Feedback>还没有对局记录。
            <Link className={styles.link} to="/game/acquire">去大厅开一桌</Link>
          </Feedback>}
          isAdmin={hasAdminRole(profile.data)}
          logoutPending={logoutAction.pending}
          logoutError={logoutAction.error}
          onLogout={() => void handleLogout()}
         historyError={historyError} onHistoryRetry={retryProfileHistory} />}
    </AppShell>;
  }
}
export function Guide() {

  const navigate = useNavigate();
  const profile = useAcquireResource(getProfile);
  const [prices, setPrices] = useState(false);
  const guide = useGuideSteps(guideSteps);
  const step = guide.current;
  const handlePrimaryAction = () => {
    if (guide.isLast) {
      navigate('/game/acquire?create=1');
      return;
    }
    guide.next();
  };

{
    return <AppShell title="玩法指南" profile={profile.data} compactMobileFooter>
      <GameGuidePage
        visual={<img src={tableArt} alt="Acquire 桌面材质示意" />}
        facts={[
          { icon: <Users />, value: '2–6', label: '人' },
          { icon: <Clock />, value: '45–90', label: '分钟' },
          { icon: <Building2 />, value: '108', label: '块地' },
        ]}
        tabs={guideSteps.map((item, index) => ({
          value: index,
          label: `${String(index + 1).padStart(2, '0')} ${item.tab}`,
        }))}
        index={guide.index}
        onSelect={guide.select}
        eyebrow="THE ESSENTIALS"
        title={step.title}
        description={step.text}
        points={step.points}
        hint="本页遵循当前在线版本。股价、并列分红与超时处理以实际游戏服务为准。"
        primaryLabel={guide.isLast ? '创建房间' : '下一步'}
        onPrimary={handlePrimaryAction}
        secondaryAction={<ActionButton onClick={() => setPrices(true)}>
          股价速查</ActionButton>}
      />
      {prices && <StockPrices onClose={() => setPrices(false)} />}
    </AppShell>;
  }
}
