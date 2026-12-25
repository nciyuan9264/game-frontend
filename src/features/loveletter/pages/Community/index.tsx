import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock3, Heart, Layers3, Users } from 'lucide-react';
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

import type {
  LeaderboardSortDim,
  LoveLetterLeaderboardEntry,
} from '@/features/game-core/model/history';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { AppShell, PlayerAvatar } from '../../components/AppShell';
import { Dialog } from '../../components/Dialog';
import { LoveLetterLoading } from '../../components/LoadingState';
import { PlayingCard, Portrait } from '../../components/Card';
import { ROLES, goalFor } from '../../model/roles';
import stillLife from '../../assets/still-life.webp';

const isRankEntry = (
  entry: LoveLetterLeaderboardEntry | { totalGames: number },
): entry is LoveLetterLeaderboardEntry => 'avgRank' in entry;

export function Rankings() {

  const profile = useAsyncResource(getProfile);
  const [mode, setMode] = useState<'rank' | 'games'>('rank');
  const sentinel = useRef<HTMLDivElement>(null);
  const sort: LeaderboardSortDim = mode === 'games' ? 'totalGames' : 'metric';
  const leaderboard = useGameLeaderboard<LoveLetterLeaderboardEntry>({
    gameType: 'loveletter',
    pageSize: 20,
    sort,
    isEntry: isRankEntry,
  });
  useInfiniteLoad(
    sentinel,
    leaderboard.entries.length > 0 && leaderboard.hasMore
      && !leaderboard.loading && !leaderboard.error,
    leaderboard.loadMore,
  );



{
    return <AppShell title="心意排行" profile={profile.data}>
      <GameRankingsPage eyebrow="PALM LETTER LEADERBOARD"
        title="宫廷执笔人榜"
        description="用平均名次衡量稳定发挥，也记录每一场完整的好感赛。"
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
          && <LoveLetterLoading title="正在整理宫廷名册。"
            description="同步最新完成对局" />}
          {leaderboard.error && !leaderboard.entries.length
            && <Feedback error>{leaderboard.error}
              <ActionButton onClick={leaderboard.retry}>重试</ActionButton>
            </Feedback>}</>}
        footer={<div ref={sentinel} className="ll-infinite">
          {leaderboard.loading && !!leaderboard.entries.length && '继续加载中…'}
          {!leaderboard.loading && !leaderboard.hasMore
            && !!leaderboard.entries.length && '已经到底了'}
        </div>}
      />
    </AppShell>;
  }
}

const guideSteps = [
  {
    tab: '上手',
    eyebrow: '01 / HOW TO PLAY',
    title: '摸一张，打出一张。',
    text: '每轮开始时，每人持有 1 张牌。轮到你时先摸 1 张，再从两张中打出 1 张并结算角色效果。',
    points: ['成为本轮唯一未出局者即可获胜。', '牌堆耗尽时，未出局者比较手牌点数。', '最高点数相同则共同获胜，各得 1 枚好感。'],
  },
  {
    tab: '角色',
    eyebrow: '02 / TEN CONFIDANTS',
    title: '十位角色，十种心意。',
    text: '21 张牌包含密探到公主十种角色。点数决定轮末比较，效果决定你如何留在局中。',
    points: ['卫兵不能猜卫兵，但可以猜密探。', '神父与男爵的具体牌值只对相关玩家可见。', '侍女保护持续到本人下一个回合开始。'],
  },
  {
    tab: '特殊',
    eyebrow: '03 / UNSPOKEN RULES',
    title: '有些选择，不只看点数。',
    text: '伯爵夫人、公主、大臣和王子会改变普通的摸一张、打一张节奏。',
    points: ['伯爵夫人与王子或国王同持时，必须打出伯爵夫人。', '公主只要被弃掉，持有者立即出局。', '大臣保留一张，其余按选择顺序放回牌堆底。'],
  },
  {
    tab: '好感',
    eyebrow: '04 / FAVORS & VICTORY',
    title: '把心意，一枚一枚收好。',
    text: '一场线上对局由多轮组成。达到人数对应的好感目标，即赢得整场。',
    points: ['2 / 3 / 4 / 5–6 人目标分别为 6 / 5 / 4 / 3。', '唯一使用过密探且仍存活的玩家额外获得 1 枚好感。', '同一轮多人达到目标时，可以共同赢得整场。'],
  },
] as const;

export function Guide() {

  const navigate = useNavigate();
  const profile = useAsyncResource(getProfile);
  const guide = useGuideSteps(guideSteps);
  const [detail, setDetail] = useState<number>();
  const step = guide.current;

{
    return <AppShell title="玩法指南" profile={profile.data} compactMobileFooter>
      <GameGuidePage
        visual={<img src={stillLife} alt="信件、玫瑰与缎带" />}
        facts={[
          { icon: <Users />, value: '2–6', label: '人' },
          { icon: <Clock3 />, value: '约 20', label: '分钟' },
          { icon: <Layers3 />, value: '21', label: '张牌' },
        ]}
        tabs={guideSteps.map((item, index) => ({
          value: index,
          label: `${String(index + 1).padStart(2, '0')} ${item.tab}`,
        }))}
        index={guide.index} onSelect={guide.select}
        eyebrow={step.eyebrow}
        title={step.title} description={step.text}
        points={step.points}
        detail={<>{guide.index === 1 && <div className="ll-guide-roles">
          {ROLES.map(item => <button type="button" key={item.rank}
            onClick={() => setDetail(item.rank)}>
            <Portrait rank={item.rank} /><span><b>{item.rank} · {item.name}</b>
              <small>{item.short}</small></span><i>×{item.count}</i>
          </button>)}</div>}
          {guide.index === 3 && <div className="ll-goals">
            {[2, 3, 4, 5, 6].map(players => <span key={players}>
              <small>{players} 人局</small><Heart size={13} />
              <b>{goalFor(players)}</b><em>枚好感</em>
            </span>)}</div>}</>}
        hint="本页对应当前在线的 21 张牌新版；随机、计时和合法操作以服务端为准。"
        primaryLabel={guide.isLast ? '创建房间' : '下一章'}
        onPrimary={() => guide.isLast ? navigate('/game/loveletter') : guide.next()}
      />
      {detail != null && <Dialog title={`${ROLES[detail].name} · 角色详情`}
        onClose={() => setDetail(undefined)}><div className="ll-card-detail">
        <PlayingCard rank={detail} /><div><span className="ll-eyebrow">
          {ROLES[detail].en}</span>
          <h2>{ROLES[detail].verb}，是一种选择。</h2>
          <p>{ROLES[detail].effect}</p>
          <small>点数 {detail} · 共 {ROLES[detail].count} 张</small>
        </div></div>
      </Dialog>}
    </AppShell>;
  }
}

export function My() {

  const profile = useAsyncResource(getProfile);
  const stats = useGameStats('loveletter');
  const history = useGameHistory({ gameType: 'loveletter', pageSize: 20 });
  const logout = useGameLogout();
  const [panel, setPanel] = useState<'logout'>();
  const handleLogout = useCallback(async () => {
    await logout.run();
  }, [logout]);
  const loading = profile.loading && !profile.data
    || stats.loading && !stats.data
    || history.loading && !history.games.length;

{
    const historyItems = history.games.map(game => {
      const me = game.players?.find(player =>
        String(player.userID) === String(profile.data?.id));
      return {
        id: String(game.id),
        title: game.roomID,
        detail: `${me?.isWinner ? '本场获胜' : `最终第 ${me?.finalRank ?? '—'} 名`
        } · ${me?.finalScore ?? 0} 枚好感 · ${
          Math.max(0, Math.round(game.durationSeconds / 60))} 分钟`,
        accessory: game.endedAt ? '回放' : '进行中',
        href: game.endedAt ? `/game/loveletter/replay/${game.id}` : undefined,
      };
    });
    return <AppShell title="我的信件" profile={profile.data} compactMobileFooter>
      {loading
        ? <LoveLetterLoading title="正在整理你的信件档案。"
          description="同步身份、战绩与历史对局" />
        : <GameProfilePage
          avatar={<PlayerAvatar name={profile.data?.name || '执笔人'}
            avatar={profile.data?.avatar} size={60} />}
          eyebrow="ONLINE LETTER KEEPER"
          name={profile.data?.name || '执笔人'}
          playerID={profile.data?.id ?? '—'}
          email={profile.data?.email}
          stats={[
            { label: '完成对局', value: stats.data?.totalGames ?? 0 },
            { label: '胜场', value: stats.data?.wins ?? 0 },
            { label: '平均好感', value: (stats.data?.avgScore ?? 0).toFixed(1) },
          ]}
          historyTitle="信件档案"
          historyItems={historyItems}
          historyHasMore={history.hasMore && !history.error}
          historyLoading={history.loading}
          onHistoryLoadMore={history.loadMore}
          emptyHistory={<Feedback>第一封信，等你落笔。
            <Link to="/game/loveletter">进入大厅</Link>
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
