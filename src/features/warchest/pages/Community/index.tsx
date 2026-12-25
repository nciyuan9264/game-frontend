import { gamePresentation } from '@/features/game-core/ui/presentation';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Check, Clock3, Flag, Heart, Info, Layers, Search, Swords, Users } from 'lucide-react';
import { GameGuidePage, GameProfilePage, GameRankingsPage } from '@/components/GameUI/GamePublicPages';

import { getProfile, hasAdminRole } from '@/features/game-core/api/auth';
import { useGameHistory } from '@/features/game-core/hooks/useGameHistory';
import { useGameLeaderboard } from '@/features/game-core/hooks/useGameLeaderboard';
import { useGameLogout } from '@/features/game-core/hooks/useGameLogout';
import { useGameStats } from '@/features/game-core/hooks/useGameStats';
import { useGuideSteps } from '@/features/game-core/hooks/useGuideSteps';

import type {
  LeaderboardSortDim,
  WarChestLeaderboardEntry,
} from '@/features/game-core/model/history';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import {
  Shell,
  Loading,
  Notice,
  PlayerAvatar,
} from '../../components/Shell';
import {
  UNIT_IDS,
  UNITS,
  type UnitId,
} from '../../model';
import { Coin, Eyebrow, Modal, TroopArt } from '../../visuals';

const guideSteps = gamePresentation.warchest.guide.chapters;

const category = (type: UnitId) => {
  if (['archer', 'crossbow'].includes(type)) return 'ranged';
  if (['light', 'cavalry', 'lancer'].includes(type)) return 'mounted';
  if (['ensign', 'marshall', 'priest'].includes(type)) return 'support';
  return 'foot';
};

export function Army() {
  const profile = useAsyncResource(getProfile);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [favourites, setFavourites] = useState<UnitId[]>([]);
  const [detail, setDetail] = useState<UnitId>();
  const units = UNIT_IDS.filter(type => {
    const matches = `${UNITS[type].name}${UNITS[type].en}`.toLowerCase()
      .includes(query.trim().toLowerCase());
    return matches && (filter === 'all'
      || filter === 'fav' && favourites.includes(type)
      || category(type) === filter);
  });
  return <Shell title="兵种图鉴" profile={profile.data}><main className="page army-page">
    <div className="page-title"><div><Eyebrow>KNOW YOUR LEGION</Eyebrow>
      <h1>各有所长，合而为军。</h1><p>完整基础版 16 兵种；每局双方各获得 4 种，王室币另计。</p></div>
      <span className="collection-count">16 <small>/ 基础版兵种</small></span></div>
    <div className="library-toolbar"><div className="tabs">{[
      ['all', '全部兵种'], ['foot', '步兵'], ['ranged', '远程'],
      ['mounted', '骑兵'], ['support', '支援'], ['fav', '已收藏'],
    ].map(([id, name]) => <button type="button" key={id}
      className={filter === id ? 'active' : ''} onClick={() => setFilter(id)}>
      {name}{id === 'fav' && <span>{favourites.length}</span>}</button>)}</div>
      <label className="search-field"><Search size={16} /><input aria-label="搜索兵种"
        placeholder="搜索名称" value={query} onChange={event => setQuery(event.target.value)} /></label></div>
    <div className="unit-library">{units.map(type => <article className="library-card" key={type}>
      <button className={`favourite-button ${favourites.includes(type) ? 'saved' : ''}`}
        type="button" aria-label={`${favourites.includes(type) ? '取消收藏' : '收藏'}${UNITS[type].name}`}
        onClick={() => setFavourites(current => current.includes(type)
          ? current.filter(value => value !== type) : [...current, type])}>
        <Heart size={16} fill={favourites.includes(type) ? 'currentColor' : 'none'} /></button>
      <button className="library-detail" type="button" onClick={() => setDetail(type)}>
        <div className="library-art"><TroopArt type={type} />
          <span className="library-art-number">{String(UNITS[type].art + 1).padStart(2, '0')}</span>
          {UNITS[type].art >= 8 && <span className="complete-unit-tag">完整基础版</span>}</div>
        <div className="library-card-copy"><div><Eyebrow>{UNITS[type].en}</Eyebrow>
          <h3>{UNITS[type].name}</h3></div><Coin type={type} size={42} />
          <p>{UNITS[type].role}<span>{UNITS[type].total} 枚币</span></p>
          <div className="library-ability"><b>{UNITS[type].kind.split(' · ')[1]}</b>
            <ArrowUpRight size={15} /></div></div></button></article>)}</div>
    {!units.length && <div className="empty-state"><Swords size={34} />
      <h3>{filter === 'fav' ? '还没有收藏兵种' : '没有找到这个兵种'}</h3>
      <p>调整筛选，继续浏览完整基础兵种。</p></div>}
    <p className="demo-note"><Info size={14} />不包含扩展兵种；皇家卫队采用发行方认可的修订卡面。</p>
    {detail && <UnitDialog type={detail} onClose={() => setDetail(undefined)} />}
  </main></Shell>;
}

function UnitDialog({ type, onClose }: { type: UnitId; onClose: () => void }) {
  return <Modal title={UNITS[type].name} eyebrow={UNITS[type].en} onClose={onClose}
    className="unit-detail-modal" footer={<button className="button primary full"
      type="button" onClick={onClose}>知道了 <Check size={17} /></button>}>
    <div className="unit-detail-art"><TroopArt type={type} /><Coin type={type} size={64} /></div>
    <h3>{UNITS[type].kind}</h3><p>{UNITS[type].ability}</p>
    {UNITS[type].restriction && <div className="warning-note">{UNITS[type].restriction}</div>}
    <p className="muted">{UNITS[type].tip}</p>
    <div className="info-note"><Layers size={17} />全套 {UNITS[type].total} 枚 · 开局 2 枚入袋</div>
  </Modal>;
}

export function Guide() {

  const navigate = useNavigate();
  const profile = useAsyncResource(getProfile);
  const guide = useGuideSteps(guideSteps);
  const current = guide.current;

{
    return <Shell title="玩法指南" profile={profile.data} compactMobileFooter>
      <><GameGuidePage
        visual={<div className="mobile-guide-unit"><TroopArt
          type={(['sword', 'light', 'ensign', 'cavalry'] as UnitId[])[
            guide.index
          ]} /></div>}
        facts={[
          { icon: <Users />, value: '2', label: '位指挥官' },
          { icon: <Clock3 />, value: '90', label: '秒行动' },
          { icon: <Flag />, value: '6', label: '据点即胜' },
        ]}
        tabs={guideSteps.map((step, index) => ({
          value: index,
          label: `${String(index + 1).padStart(2, '0')} ${step.name}`,
        }))}
        index={guide.index}
        onSelect={guide.select}
        eyebrow={current.en}
        title={current.title}
        description={current.copy}
        detail={<p>{current.extra}</p>}
        hint={current.note}
        primaryLabel={guide.isLast ? '创建房间' : '下一步'}
        onPrimary={() => guide.isLast ? navigate('/game/warchest') : guide.next()}
        secondaryAction={<Link className="button secondary"
          to="/game/warchest/army">
          <Swords size={16} />兵种图鉴
        </Link>}
      /></>
    </Shell>;
  }
}

export function Rankings() {

  const profile = useAsyncResource(getProfile);
  const [mode, setMode] = useState<'winRate' | 'games'>('winRate');
  const sort: LeaderboardSortDim = mode === 'games' ? 'totalGames' : 'metric';
  const leaderboard = useGameLeaderboard<WarChestLeaderboardEntry>({
    gameType: 'warchest', pageSize: 50, sort,
  });

{
    return <Shell title="指挥官排行" profile={profile.data}>
      <><GameRankingsPage
        eyebrow="WAR CHEST LEADERBOARD"
        title="指挥官排行"
        description="按胜率或完成场次，看见稳定的指挥官。"
        modes={[
          { value: 'winRate', label: '胜率榜' },
          { value: 'games', label: '场次榜' },
        ]}
        mode={mode}
        onModeChange={setMode}
        entries={leaderboard.entries.map(entry => ({
          id: String(entry.userID),
          displayName: entry.displayName,
          avatar: entry.avatar,
          totalGames: entry.totalGames,
          metric: `${Math.round(entry.winRate * 100)}%`,
          metricLabel: '胜率',
        }))}
        currentUserID={String(profile.data?.id ?? '')}
        renderAvatar={entry => <PlayerAvatar name={entry.displayName}
          avatar={entry.avatar} size={29} />}
        state={<>{leaderboard.loading && !leaderboard.entries.length
          && <Loading text="正在整理指挥官名册。" />}
          {leaderboard.error && <Notice error>{leaderboard.error}
            <button type="button" className="text-button"
              onClick={leaderboard.retry}>重试</button>
          </Notice>}</>}
        footer={leaderboard.hasMore && <button
          className="button secondary full" type="button"
          disabled={leaderboard.loading} onClick={leaderboard.loadMore}>
          加载更多
        </button>}
      /></>
    </Shell>;
  }
}



export function My() {

  const profile = useAsyncResource(getProfile);
  const stats = useGameStats('warchest');
  const history = useGameHistory({ gameType: 'warchest', pageSize: 20 });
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
        title: game.roomID,
        detail: `${me?.isWinner ? '胜利' : '失利'} · ${
          me?.finalScore ?? '—'} / 6 据点 · ${
          Math.max(0, Math.round(game.durationSeconds / 60))} 分钟`,
        accessory: game.endedAt ? '回放' : '进行中',
        href: game.endedAt ? `/game/warchest/replay/${game.id}` : undefined,
      };
    });
    return <Shell title="我的战绩" profile={profile.data} compactMobileFooter>
      <>{loading
        ? <Loading text="正在整理你的战场纪事。" />
        : <GameProfilePage
          avatar={<PlayerAvatar name={profile.data?.name || '指挥官'}
            avatar={profile.data?.avatar} size={60} />}
          eyebrow="THE COMMANDER"
          name={profile.data?.name || '指挥官'}
          playerID={profile.data?.id ?? '—'}
          email={profile.data?.email}
          stats={[
            { label: '完成对局', value: stats.data?.totalGames ?? 0 },
            { label: '胜局', value: stats.data?.wins ?? 0 },
            { label: '胜率', value: `${Math.round(
              (stats.data?.winRate ?? 0) * 100)}%` },
          ]}
          historyTitle="战场纪事"
          historyItems={historyItems}
          historyHasMore={history.hasMore && !history.error}
          historyLoading={history.loading}
          onHistoryLoadMore={history.loadMore}
          emptyHistory={<Notice>下一页，等待你来书写。
            <Link className="text-button" to="/game/warchest">
              开始第一场交锋
            </Link>
          </Notice>}
          isAdmin={hasAdminRole(profile.data)}
          logoutPending={logout.pending}
          logoutError={logout.error}
          onLogout={() => setLogoutOpen(true)}
         historyError={history.error} onHistoryRetry={history.retry} />}</>
      {logoutOpen && <Modal title="离开当前账号？" eyebrow="SIGN OUT"
        onClose={() => setLogoutOpen(false)}
        footer={<><button className="button secondary" type="button"
          onClick={() => setLogoutOpen(false)}>取消</button>
          <button className="button primary" type="button"
            disabled={logout.pending} onClick={() => void logout.run()}>
            退出登录
          </button></>}>
        <p>退出不会删除战绩与回放，下次登录后仍可查看。</p>
        {logout.error && <Notice error>{logout.error}</Notice>}
      </Modal>}
    </Shell>;
  }
}
