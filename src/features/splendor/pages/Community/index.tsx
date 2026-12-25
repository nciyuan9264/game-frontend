import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock, Crown, Users } from 'lucide-react';
import { GameGuidePage, GameProfilePage, GameRankingsPage } from '@/components/GameUI/GamePublicPages';
import { getProfile, hasAdminRole } from '@/features/game-core/api/auth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { ActionButton } from '@/components/GameUI/ActionButton';

import { Feedback } from '@/components/GameUI/Panel';
import { useGameHistory } from '@/features/game-core/hooks/useGameHistory';
import { useGameLeaderboard } from '@/features/game-core/hooks/useGameLeaderboard';
import { useGameLogout } from '@/features/game-core/hooks/useGameLogout';
import { useGameStats } from '@/features/game-core/hooks/useGameStats';
import { useGuideSteps } from '@/features/game-core/hooks/useGuideSteps';

import type {
  LeaderboardEntry,
  LeaderboardSortDim,
} from '@/features/game-core/model/history';
import { AppShell, PlayerAvatar } from '../../components/AppShell';
import { Artwork } from '../../components/Artwork';
import { Dialog } from '../../components/Dialog';
import { SplendorLoading } from '../../components/LoadingState';
import styles from './index.module.less';

const guideSteps = [
  {
    eyebrow: 'COLLECT',
    title: '先有宝石，再有可能。',
    paragraphs: [
      '拿取 3 种不同色各 1 枚，或拿取同色 2 枚。同色拿取前，银行必须至少有该色 4 枚。',
      '如果普通宝石种类不足，就按可用颜色选择。黄金不能直接拿取。',
    ],
    callout: '筹码上限在回合结束时检查，超过 10 枚需要精确退还多出的筹码。',
  },
  {
    eyebrow: 'DEVELOP',
    title: '每一次购买，都是积累。',
    paragraphs: [
      '从市场或自己的预留中购买 1 张卡。每张已购卡带来 1 枚永久折扣，部分卡还带来声望。',
      '先从原价减去对应颜色的折扣，再支付同色筹码，黄金自动补足剩余缺口。',
    ],
    callout: '折扣足够时可以免费购卡，公开卡被买走后会从相同等级补入一张。',
  },
  {
    eyebrow: 'RESERVE',
    title: '好机会，可以先留住。',
    paragraphs: [
      '从公开市场预留 1 张发展卡。银行有黄金时，同时获得 1 枚黄金；黄金用完仍可预留。',
      '预留卡只有你可以购买，其他玩家只能看到你的预留数量。',
    ],
    callout: '最多同时预留 3 张，不能主动弃掉，只有购买才能腾出位置。',
  },
  {
    eyebrow: 'ATTRACT',
    title: '让你的收藏，赢得青睐。',
    paragraphs: [
      '回合结束时，永久折扣达到贵族要求就会自动迎来一位贵族，获得 3 点声望。',
      '任一玩家达到 15 点后完成当前轮。最高声望获胜；同分时发展卡更少者优先。',
    ],
    callout: '行动次数相同后才结算；声望和发展卡数量都相同则共享胜利。',
  },
] as const;

export function Rankings() {

  const profile = useAsyncResource(getProfile);
  const [mode, setMode] = useState<'score' | 'games'>('score');
  const sort: LeaderboardSortDim = mode === 'games' ? 'totalGames' : 'metric';
  const { entries, loading, error, retry } = useGameLeaderboard<LeaderboardEntry>({
    gameType: 'splendor',
    pageSize: 50,
    sort,
  });



{
    return <AppShell title="收藏家榜" profile={profile.data}>
      <GameRankingsPage eyebrow="SPLENDOR LEADERBOARD"
        title="收藏家荣誉榜"
        description="用平均名次衡量稳定发挥，也记录每一场完成的珠宝展。"
        modes={[
          { value: 'score', label: '战绩榜' },
          { value: 'games', label: '场次榜' },
        ]}
        mode={mode} onModeChange={setMode}
        entries={entries.map(entry => ({
          id: String(entry.userID),
          displayName: entry.displayName,
          avatar: entry.avatar,
          totalGames: entry.totalGames,
          metric: 'avgRank' in entry ? entry.avgRank.toFixed(2) : '—',
          metricLabel: '平均名次',
        }))}
        currentUserID={String(profile.data?.id ?? '')}
        renderAvatar={entry => <PlayerAvatar name={entry.displayName} avatar={entry.avatar} size={29} />}
        state={<>{loading && !entries.length
          && <SplendorLoading title="正在整理皇家名册。" description="载入排行榜记录" />}
          {error && <Feedback error>{error}
            <ActionButton onClick={retry}>重试</ActionButton>
          </Feedback>}</>}
      />
    </AppShell>;
  }
}

export function Guide() {

  const navigate = useNavigate();
  const profile = useAsyncResource(getProfile);
  const guide = useGuideSteps(guideSteps);
  const step = guide.index;
  const current = guide.current;

{
    return <AppShell title="玩法指南" profile={profile.data} compactMobileFooter>
      <GameGuidePage
        visualFill
        visual={<Artwork index={[0, 6, 4, 8][step]} />}
        facts={[
          { icon: <Users />, value: '2–4', label: '人' },
          { icon: <Clock />, value: '约 30', label: '分钟' },
          { icon: <Crown />, value: '15', label: '声望终局' },
        ]}
        tabs={guideSteps.map((_item, index) => ({
          value: index,
          label: `${String(index + 1).padStart(2, '0')} ${
            ['拿取宝石', '购买发展卡', '公开预留', '贵族与终局'][index]}`,
        }))}
        index={step} onSelect={guide.select}
        eyebrow={current.eyebrow}
        title={current.title}
        description={current.paragraphs[0]}
        points={current.paragraphs.slice(1)}
        hint={current.callout}
        primaryLabel={guide.isLast ? '创建房间' : '下一步'}
        onPrimary={() => guide.isLast ? navigate('/game/splendor') : guide.next()}
      />
    </AppShell>;
  }
}



export function My() {

  const profile = useAsyncResource(getProfile);
  const stats = useGameStats('splendor');

const { games, loading, error, hasMore, loadMore , retry: retryProfileHistory} = useGameHistory({ gameType: 'splendor', pageSize: 20 });
  const logoutAction = useGameLogout();
  const [panel, setPanel] = useState<'logout'>();
  const doLogout = async () => {
    await logoutAction.run();
  };
  const firstLoading = profile.loading && !profile.data || stats.loading && !stats.data || loading && !games.length;


{
    const historyItems = games.map(game => {
      const me = game.players?.find(player =>
        String(player.userID) === String(profile.data?.id));
      return {
        id: String(game.id),
        title: `房间 ${game.roomID}`,
        detail: `${new Date(game.startedAt).toLocaleString('zh-CN')} · ${
          Math.max(0, Math.round(game.durationSeconds / 60))} 分钟`,
        accessory: me?.isWinner ? '本局获胜' : game.endedAt ? '已结束' : '进行中',
        href: game.endedAt ? `/game/splendor/replay/${game.id}` : undefined,
      };
    });
    return <AppShell title="我的收藏" profile={profile.data} compactMobileFooter>
      {firstLoading
        ? <SplendorLoading title="正在整理你的收藏档案。"
          description="同步身份、战绩与对局记录" />
        : <GameProfilePage
          avatar={<PlayerAvatar name={profile.data?.name ?? '玩家'}
            avatar={profile.data?.avatar} size={60} />}
          eyebrow="THE GEM COLLECTOR"
          name={profile.data?.name || '玩家'}
          playerID={profile.data?.id ?? '—'}
          email={profile.data?.email}
          stats={[
            { label: '对局', value: stats.data?.totalGames ?? 0 },
            { label: '胜场', value: stats.data?.wins ?? 0 },
            { label: '平均声望', value: (stats.data?.avgScore ?? 0).toFixed(1) },
          ]}
          historyTitle="过去的精彩"
          historyItems={historyItems}
          historyHasMore={hasMore && !error}
          historyLoading={loading}
          onHistoryLoadMore={loadMore}
          emptyHistory={<Feedback>还没有对局记录。
            <Link to="/game/splendor">去大厅开一桌</Link>
          </Feedback>}
          isAdmin={hasAdminRole(profile.data)}
          logoutPending={logoutAction.pending}
          logoutError={logoutAction.error}
          onLogout={() => setPanel('logout')}
         historyError={error} onHistoryRetry={retryProfileHistory} />}
      {panel === 'logout' && <Dialog title="退出当前收藏家账号？"
        eyebrow="UNTIL NEXT TIME" onClose={() => setPanel(undefined)}
        footer={<><ActionButton onClick={() => setPanel(undefined)}>取消</ActionButton>
          <ActionButton variant="danger" pending={logoutAction.pending}
            onClick={() => void doLogout()}>确认退出</ActionButton></>}>
        <p className={styles.logoutCopy}>退出后将返回登录页。</p>
        {logoutAction.error && <Feedback error>{logoutAction.error}</Feedback>}
      </Dialog>}
    </AppShell>;
  }
}
