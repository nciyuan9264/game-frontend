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

import type { LeaderboardSortDim, CantStopLeaderboardEntry } from '@/features/game-core/model/history';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import campArt from '../../assets/camp.webp';
import { AppShell, Bull, PlayerAvatar } from '../../components/AppShell';
import { NumberCard } from '../../components/Card';
import { Dialog } from '../../components/Dialog';
import { CantStopLoading } from '../../components/LoadingState';
import { columnHeight } from '../../model/board';

const isRankEntry = (entry: CantStopLeaderboardEntry | { totalGames: number }): entry is CantStopLeaderboardEntry => 'winRate' in entry;

export function Rankings() {

  const profile = useAsyncResource(getProfile);
  const [mode, setMode] = useState<'rank' | 'games'>('rank');
  const sentinel = useRef<HTMLDivElement>(null);
  const sort: LeaderboardSortDim = mode === 'games' ? 'totalGames' : 'metric';
  const leaderboard = useGameLeaderboard<CantStopLeaderboardEntry>({ gameType: 'cantstop', pageSize: 20, sort, isEntry: isRankEntry });
  useInfiniteLoad(sentinel, leaderboard.entries.length > 0 && leaderboard.hasMore && !leaderboard.loading && !leaderboard.error, leaderboard.loadMore);


{
    return <AppShell title="登顶排行" profile={profile.data}>
      <GameRankingsPage eyebrow="CAN'T STOP LEADERBOARD"
        title="山路登顶榜"
        description="用胜率衡量稳定发挥，也记录每一场完整线上对局。"
        modes={[
          { value: 'rank', label: '胜率' },
          { value: 'games', label: '完成场次' },
        ]}
        mode={mode} onModeChange={setMode}
        entries={leaderboard.entries.map(entry => ({
          id: String(entry.userID),
          displayName: entry.displayName,
          avatar: entry.avatar,
          totalGames: entry.totalGames,
          metric: `${(entry.winRate * 100).toFixed(1)}%`,
          metricLabel: '胜率',
        }))}
        currentUserID={String(profile.data?.id ?? '')}
        renderAvatar={entry => <PlayerAvatar name={entry.displayName}
          avatar={entry.avatar} size={29} />}
        state={<>{leaderboard.loading && !leaderboard.entries.length
          && <CantStopLoading title="正在整理山路榜单。"
            description="同步最新完成对局" />}
          {leaderboard.error && !leaderboard.entries.length
            && <Feedback error>{leaderboard.error}
              <ActionButton onClick={leaderboard.retry}>重试</ActionButton>
            </Feedback>}</>}
        footer={<div ref={sentinel} className="cs-infinite">
          {leaderboard.loading && !!leaderboard.entries.length && '继续加载中…'}
          {!leaderboard.loading && !leaderboard.hasMore
            && !!leaderboard.entries.length && '已经到底了'}
        </div>}
      />
    </AppShell>;
  }
}

const guideSteps = [
  { tab: '掷骰', eyebrow: '01 / ROLL FOUR DICE', title: '四枚骰子，三种配对。', text: '每回合同时掷出四枚六面骰，再把它们两两分组。每组点数和对应 2 到 12 号路线。', points: ['四枚骰子固定有三种配对方式。', '同一个点数出现两次时，会在同一路线前进两步。', '掷骰后不能直接收手，必须先完成一个合法配对。'] },
  { tab: '路线', eyebrow: '02 / THREE RUNNERS', title: '每回合最多三条路线。', text: '临时攀登者代表本回合尚未保存的进度。一个回合里最多只能启用三条不同路线。', points: ['已有临时标记的路线可以继续前进。', '三条路线已满后，不能开启第四条新路线。', '服务端会过滤出所有合法配对方案。'] },
  { tab: '收手', eyebrow: '03 / BANK OR BUST', title: '再高一点，还是见好就收。', text: '成功推进后，可以继续掷骰，也可以收手保存本回合进度。若下一掷没有任何合法配对，本回合临时进度全部失去。', points: ['失手不会清除之前已经保存的进度。', '收手后进度才真正落袋。', '真人阶段固定 60 秒，超时由公平 AI 代为执行。'] },
  { tab: '登顶', eyebrow: '04 / CLAIM A COLUMN', title: '到顶之后，还要收手。', text: '临时标记到达路线终点，只是暂时登顶。选择收手后才正式占领该路线，并关闭这条路线。', points: ['被占领的路线所有人都不能再使用。', '其他玩家在该路线的已保存进度会被移除。', '率先占领三条路线的玩家立即获胜。'] },
  { tab: '公平', eyebrow: '05 / SERVER AUTHORITY', title: '骰子、合法操作和结算都在服务端。', text: '前端只展示权威状态并提交玩家选择；骰子、路线推进、失手、收手和历史回放均由服务端记录。', points: ['断线后可以通过原房间重连。', 'AI 与超时动作会在行动日志中标记。', '历史回放直接使用服务端快照。'] },
] as const;

export function Guide() {

  const navigate = useNavigate();
  const profile = useAsyncResource(getProfile);
  const guide = useGuideSteps(guideSteps);
  const step = guide.current;
  const detail = <>
    {guide.index === 0 && <div className="cs-guide-sixth">
      {[2, 3, 4, 5].map(value =>
        <NumberCard key={value} value={value} compact />)}
      <ArrowRight size={20} /><span><Bull size={20} /><b>配成两组路线</b></span>
    </div>}
    {guide.index === 1 && <div className="cs-guide-rows">
      {[6, 7, 8].map((route, index) => <span key={route}
        className={route === 7 ? 'right' : ''}>
        <b>攀登者 {index + 1}</b><NumberCard value={route} compact />
        <small>{columnHeight(route)} 阶路线</small>
        {route === 7 && <Check size={14} />}
      </span>)}</div>}
    {guide.index === 3 && <div className="cs-point-guide">
      {[2, 5, 7, 9, 12].map(value => <span key={value}>
        <NumberCard value={value} /><b>{columnHeight(value)} 阶</b>
      </span>)}</div>}
  </>;

{
    return <AppShell title="玩法指南" profile={profile.data} compactMobileFooter>
      <GameGuidePage
        visual={<img src={campArt} alt="山路、骰子与登顶旗帜" />}
        facts={[
          { icon: <Users />, value: '2–4', label: '人' },
          { icon: <Clock3 />, value: '约 20', label: '分钟' },
          { icon: <Layers3 />, value: '11', label: '条路线' },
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
        onPrimary={() => guide.isLast ? navigate('/game/cantstop') : guide.next()}
      />
    </AppShell>;
  }
}

export function My() {

  const profile = useAsyncResource(getProfile);
  const stats = useGameStats('cantstop');
  const history = useGameHistory({ gameType: 'cantstop', pageSize: 20 });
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
        } · ${me?.finalScore ?? 0} 条路线 · ${
          Math.max(0, Math.round(game.durationSeconds / 60))} 分钟`,
        accessory: game.endedAt ? '回放' : '进行中',
        href: game.endedAt ? `/game/cantstop/replay/${game.id}` : undefined,
      };
    });
    return <AppShell title="我的牌局" profile={profile.data} compactMobileFooter>
      {loading
        ? <CantStopLoading title="正在整理你的山路档案。"
          description="同步身份、战绩与历史对局" />
        : <GameProfilePage
          avatar={<PlayerAvatar name={profile.data?.name || '山路玩家'}
            avatar={profile.data?.avatar} size={60} />}
          eyebrow="ONLINE CLIMBER"
          name={profile.data?.name || '山路玩家'}
          playerID={profile.data?.id ?? '—'}
          email={profile.data?.email}
          stats={[
            { label: '完成对局', value: stats.data?.totalGames ?? 0 },
            { label: '胜场', value: stats.data?.wins ?? 0 },
            { label: '平均占列', value: (stats.data?.avgScore ?? 0).toFixed(1) },
          ]}
          historyTitle="牌局档案"
          historyItems={historyItems}
          historyHasMore={history.hasMore && !history.error}
          historyLoading={history.loading}
          onHistoryLoadMore={history.loadMore}
          emptyHistory={<Feedback>第一桌故事，还没开始。
            <Link to="/game/cantstop">进入大厅</Link>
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
