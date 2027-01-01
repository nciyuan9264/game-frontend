import { useState } from 'react';
import { Link } from 'react-router-dom';

import { GameProfilePage } from '@/components/GameUI/GamePublicPages';
import { Feedback } from '@/components/GameUI/Panel';
import { getProfile, hasAdminRole } from '@/features/game-core/api/auth';
import { useGameHistory } from '@/features/game-core/hooks/useGameHistory';
import { useGameLogout } from '@/features/game-core/hooks/useGameLogout';
import { useGameStats } from '@/features/game-core/hooks/useGameStats';

import type { Game } from '@/features/game-core/model/history';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import {
  AppShell,
  ProfileMonogram,
} from '../../components/AppShell';
import { FugitiveLoading } from '../../components/LoadingState';
import { Eyebrow, Modal, roleName } from '../../components/Visual';
import type { Role } from '../../model/types';

const gameRole = (value?: string): Role =>
  value === 'marshal' ? 'marshal' : 'fugitive';

export default function Profile() {

  const profile = useAsyncResource(getProfile);
  const stats = useGameStats('fugitive');
  const history = useGameHistory({ gameType: 'fugitive', pageSize: 20 });
  const logout = useGameLogout();
  const [panel, setPanel] = useState<'logout' | 'record'>();
  const [record, setRecord] = useState<Game>();
  const loading = profile.loading && !profile.data
    || stats.loading && !stats.data
    || history.loading && !history.games.length;
  const wins = stats.data?.wins ?? 0;
  const total = stats.data?.totalGames ?? 0;


  const openRecord = (game: Game) => {
    setRecord(game);
    setPanel('record');
  };

{
    const historyItems = history.games.map(game => {
      const me = game.players?.find(player =>
        String(player.userID) === String(profile.data?.id));
      const role = gameRole(me?.gameRole);
      const startedAt = new Date(game.startedAt).toLocaleString('zh-CN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      return {
        id: String(game.id),
        title: game.roomID,
        detail: `${roleName(role)} · ${startedAt} · ${
          Math.max(0, Math.round(game.durationSeconds / 60))} 分钟`,
        accessory: me?.isWinner ? '本局获胜' : '未能获胜',
        onClick: () => openRecord(game),
      };
    });
    return <AppShell title="我的档案" profile={profile.data} compactMobileFooter>
      <>{loading
        ? <FugitiveLoading title="正在整理你的追逃档案。"
          description="同步身份、角色战绩与历史对局" />
        : <GameProfilePage
          avatar={<ProfileMonogram profile={profile.data}
            className="profile-monogram" desktopSize={60} />}
          eyebrow="ONLINE FIELD AGENT"
          name={profile.data?.name || '城市追踪者'}
          playerID={profile.data?.id ?? '—'}
          email={profile.data?.email}
          stats={[
            { label: '完成对局', value: total },
            { label: '获胜', value: wins },
            { label: '胜率', value: `${total
              ? Math.round((stats.data?.winRate ?? 0) * 100) : 0}%` },
          ]}
          historyTitle="追逃档案"
          historyItems={historyItems}
          historyHasMore={history.hasMore && !history.error}
          historyLoading={history.loading}
          onHistoryLoadMore={history.loadMore}
          emptyHistory={<Feedback>还没有追逃记录。
            <Link className="profile-empty-link" to="/game/fugitive">
              去大厅开始第一场
            </Link>
          </Feedback>}
          isAdmin={hasAdminRole(profile.data)}
          logoutPending={logout.pending}
          logoutError={logout.error}
          onLogout={() => setPanel('logout')}
         historyError={history.error} onHistoryRetry={history.retry} />}</>
      {panel === 'logout' && <Modal title="离开当前账号？" kicker="SIGN OUT"
        onClose={() => setPanel(undefined)}
        footer={<><button className="button secondary" type="button"
          onClick={() => setPanel(undefined)}>取消</button>
          <button className="button primary" type="button"
            disabled={logout.pending} onClick={() => void logout.run()}>
            {logout.pending ? '正在退出…' : '退出登录'}
          </button></>}>
        <p>退出不会删除线上战绩与历史记录，下次登录后仍可查看。</p>
      </Modal>}
      {panel === 'record' && record && <Modal
        title={record.roomID}
        kicker="YOUR COMPLETED CHASE" onClose={() => setPanel(undefined)}
        footer={<button className="button secondary full" type="button"
          onClick={() => setPanel(undefined)}>返回档案</button>}>
        {(() => {
          const me = record.players?.find(player =>
            String(player.userID) === String(profile.data?.id));
          const role = gameRole(me?.gameRole);
          return <><div className="record-detail-heading">
            <Eyebrow>{new Date(record.startedAt).toLocaleString('zh-CN')}</Eyebrow>
            <h3>{record.roomID}</h3>
            <span className={`pill ${me?.isWinner ? 'won' : ''}`}>
              {me?.isWinner ? '本局获胜' : '未能获胜'}
            </span>
          </div><dl className="record-detail-list">
            <div><dt>你的身份</dt><dd>{roleName(role)}</dd></div>
            <div><dt>对局时长</dt><dd>{
              Math.max(0, Math.round(record.durationSeconds / 60))} 分钟</dd></div>
            <div><dt>结束原因</dt><dd>{record.endReason || '正常结算'}</dd></div>
            <div><dt>房间号</dt><dd>{record.roomID}</dd></div>
          </dl><p className="notice">
            Fugitive 首发只保存结算与历史摘要，不提供正式回放入口。
          </p></>;
        })()}
      </Modal>}
    </AppShell>;
  }
}
