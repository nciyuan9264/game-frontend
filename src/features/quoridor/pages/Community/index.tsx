import { gamePresentation } from '@/features/game-core/ui/presentation';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrickWall, Clock, Footprints, Grid3X3, Route, Trophy, Users } from 'lucide-react';
import { GameGuidePage, GameProfilePage, GameRankingsPage } from '@/components/GameUI/GamePublicPages';

import { getProfile, hasAdminRole } from '@/features/game-core/api/auth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useGameHistory } from '@/features/game-core/hooks/useGameHistory';
import { useGameLeaderboard } from '@/features/game-core/hooks/useGameLeaderboard';
import { useGameLogout } from '@/features/game-core/hooks/useGameLogout';
import { useGameStats } from '@/features/game-core/hooks/useGameStats';
import { useGuideSteps } from '@/features/game-core/hooks/useGuideSteps';

import type {
  LeaderboardSortDim,
  QuoridorLeaderboardEntry,
} from '@/features/game-core/model/history';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { Feedback } from '@/components/GameUI/Panel';
import { AppShell, PlayerAvatar } from '../../components/AppShell';
import { Pawn } from '../../components/Artwork';
import { Dialog } from '../../components/Dialog';
import { QuoridorLoading } from '../../components/LoadingState';
import styles from './index.module.less';

const guideSteps = gamePresentation.quoridor.guide.chapters;



export function Rankings() {

  const profile = useAsyncResource(getProfile);
  const [mode, setMode] = useState<'winRate' | 'games'>('winRate');
  const sort: LeaderboardSortDim = mode === 'games' ? 'totalGames' : 'metric';
  const leaderboard = useGameLeaderboard<QuoridorLeaderboardEntry>({
    gameType: 'quoridor',
    pageSize: 50,
    sort,
  });


{
    return <AppShell title="棋手排行" profile={profile.data}>
      <GameRankingsPage eyebrow="QUORIDOR LEADERBOARD"
        title="QUORIDOR 棋手榜"
        description="按胜率或完成场次，看见稳定的棋手。"
        modes={[
          { value: 'winRate', label: '胜率榜' },
          { value: 'games', label: '场次榜' },
        ]}
        mode={mode} onModeChange={setMode}
        entries={leaderboard.entries.map(entry => ({
          id: String(entry.userID),
          displayName: entry.displayName,
          avatar: entry.avatar,
          totalGames: entry.totalGames,
          metric: `${Math.round(entry.winRate * 100)}%`,
          metricLabel: '胜率',
        }))}
        currentUserID={String(profile.data?.id ?? '')}
        renderAvatar={entry => <PlayerAvatar name={entry.displayName} avatar={entry.avatar} size={29} />}
        state={<>{leaderboard.loading && !leaderboard.entries.length
          && <QuoridorLoading title="正在整理棋手名册。" description="载入排行榜记录" />}
          {leaderboard.error && <Feedback error>{leaderboard.error}
            <ActionButton onClick={leaderboard.retry}>重试</ActionButton>
          </Feedback>}</>}
        footer={leaderboard.hasMore && <ActionButton
          pending={leaderboard.loading} onClick={leaderboard.loadMore}>
          加载更多
        </ActionButton>}
      />
    </AppShell>;
  }
}

export function Guide() {

  const navigate = useNavigate();
  const profile = useAsyncResource(getProfile);
  const guide = useGuideSteps(guideSteps);
  const current = guide.current;
  const visual = <>
    {guide.index === 0 && <div className={styles.openingLine}>
      <Pawn side="north" /><Route size={28} /><Pawn side="south" /></div>}
    {guide.index === 1 && <div className={styles.flipLine}>
      <Pawn side="south" /><BrickWall size={36} /><Pawn side="north" /></div>}
    {guide.index === 2 && <div className={styles.passLine}>
      <Pawn side="south" /><Footprints size={30} /><Pawn side="north" /></div>}
    {guide.index === 3 && <div className={styles.victoryLine}>
      <Pawn side="south" /><Route size={31} /><Trophy size={34} /></div>}
  </>;

{
    return <AppShell title="玩法指南" profile={profile.data} compactMobileFooter>
      <GameGuidePage
        visual={visual}
        facts={[
          { icon: <Users />, value: '2', label: '人' },
          { icon: <Clock />, value: '约 30', label: '分钟' },
          { icon: <Grid3X3 />, value: '9 × 9', label: '棋盘' },
        ]}
        tabs={guideSteps.map((step, index) => ({
          value: index,
          label: `${String(index + 1).padStart(2, '0')} ${step.name}`,
        }))}
        index={guide.index} onSelect={guide.select}
        eyebrow="THE QUORIDOR HANDBOOK"
        title={current.title} description={current.copy}
        hint={current.note}
        primaryLabel={guide.isLast ? '创建房间' : '下一步'}
        onPrimary={() => guide.isLast ? navigate('/game/quoridor') : guide.next()}
      />
    </AppShell>;
  }
}

export function My() {

  const profile = useAsyncResource(getProfile);
  const stats = useGameStats('quoridor');
  const history = useGameHistory({ gameType: 'quoridor', pageSize: 20 });
  const logout = useGameLogout();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const loading = profile.loading && !profile.data
    || stats.loading && !stats.data
    || history.loading && !history.games.length;

{
    const historyItems = history.games.map(game => {
      const me = game.players?.find(player =>
        String(player.userID) === String(profile.data?.id));
      return {
        id: String(game.id),
        title: `房间 ${game.roomID}`,
        detail: `${new Date(game.startedAt).toLocaleString('zh-CN')} · ${
          Math.max(0, Math.round(game.durationSeconds / 60))} 分钟`,
        accessory: me?.isWinner ? '胜' : '负',
        href: game.endedAt ? `/game/quoridor/replay/${game.id}` : undefined,
      };
    });
    return <AppShell title="我的棋谱" profile={profile.data} compactMobileFooter>
      {loading
        ? <QuoridorLoading title="正在整理你的棋谱。" description="同步身份、战绩与历史" />
        : <GameProfilePage
          avatar={<PlayerAvatar name={profile.data?.name ?? '棋手'}
            avatar={profile.data?.avatar} size={60} />}
          eyebrow="THE QUORIDOR PLAYER"
          name={profile.data?.name || '棋手'}
          playerID={profile.data?.id ?? '—'}
          email={profile.data?.email}
          stats={[
            { label: '对局', value: stats.data?.totalGames ?? 0 },
            { label: '胜场', value: stats.data?.wins ?? 0 },
            { label: '胜率', value: `${Math.round((stats.data?.winRate ?? 0) * 100)}%` },
          ]}
          historyTitle="过去的棋局"
          historyItems={historyItems}
          historyHasMore={history.hasMore && !history.error}
          historyLoading={history.loading}
          onHistoryLoadMore={history.loadMore}
          emptyHistory={<Feedback>还没有对局记录。
            <Link to="/game/quoridor">去大厅开始第一局</Link>
          </Feedback>}
          isAdmin={hasAdminRole(profile.data)}
          logoutPending={logout.pending} logoutError={logout.error}
          onLogout={() => setLogoutOpen(true)}
         historyError={history.error} onHistoryRetry={history.retry} />}
      {logoutOpen && <Dialog title="离开当前账号？" eyebrow="SIGN OUT"
        onClose={() => setLogoutOpen(false)}
        footer={<><ActionButton onClick={() => setLogoutOpen(false)}>取消</ActionButton>
          <ActionButton variant="danger" pending={logout.pending}
            onClick={() => void logout.run()}>退出登录</ActionButton></>}>
        <p className={styles.dialogText}>退出不会删除棋谱与战绩，下次登录后仍可查看。</p>
        {logout.error && <Feedback error>{logout.error}</Feedback>}
      </Dialog>}
    </AppShell>;
  }
}
