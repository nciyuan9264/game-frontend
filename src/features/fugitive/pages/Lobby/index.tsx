
import { GameRoomCard } from '@/components/GameUI/GameRoomCard';


import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Check, Clock3, Layers, Users } from 'lucide-react';

import { GameMobileCreateRoomDialog, GameMobileShareDialog } from '@/components/GameUI/GamePublicMobile';
import { GameLobbyPage } from '@/components/GameUI/GamePublicPages';

import { getProfile } from '@/features/game-core/api/auth';
import { useClipboardCopy } from '@/features/game-core/hooks/useClipboardCopy';
import { useGameStats } from '@/features/game-core/hooks/useGameStats';
import { useLatestAsyncAction } from '@/features/game-core/hooks/useLatestAsyncAction';

import { roomOwnerProfile } from '@/features/game-core/model/room';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import {
  createFugitiveRoom,
  lookupFugitiveRoom,
} from '../../api/room';
import {
  AppShell,
  fugitiveDialogThemeClassName,
  ProfileMonogram,
} from '../../components/AppShell';
import { FugitiveLoading } from '../../components/LoadingState';
import { ART, Eyebrow, Modal } from '../../components/Visual';
import { useFugitiveLobby } from '../../hooks/useFugitiveLobby';
import {
  FUGITIVE_PUBLIC_URL,
  roomEntry,
} from '../../model/adapters';
import type { FugitiveRoom, Visibility } from '../../model/types';









export default function Lobby() {

  const navigate = useNavigate();
  const lobby = useFugitiveLobby();
  const profile = useAsyncResource(getProfile);
  const stats = useGameStats('fugitive');
  const action = useLatestAsyncAction();
  const [panel, setPanel] = useState<'create' | 'join' | 'share'>();
  const shareClipboard = useClipboardCopy();
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [code, setCode] = useState('');
  const [foundRoom, setFoundRoom] = useState<FugitiveRoom>();
  const userID = profile.data?.id ?? '';

  const enter = (room: FugitiveRoom) => {
    if (roomEntry(room, { userID }).allowed) {
      navigate(`/game/fugitive/match?roomID=${encodeURIComponent(room.roomID)}`);
    }
  };
  const openCreate = () => {
    setVisibility('public');
    action.reset();
    setPanel('create');
  };
  const create = async () => {
    try {
      const room = await action.run(signal =>
        createFugitiveRoom(visibility, signal));
      navigate(`/game/fugitive/match?roomID=${encodeURIComponent(room.roomID)}`);
    } catch { /* Shared action exposes the error. */ }
  };
  const find = async () => {
    if (!code.trim()) return;
    setFoundRoom(undefined);
    setPanel('join');
    try {
      setFoundRoom(await action.run(signal =>
        lookupFugitiveRoom(code.trim(), signal)));
    } catch { /* Shared action exposes the error. */ }
  };
  const close = () => {
    if (action.pending) return;
    setPanel(undefined);
    setFoundRoom(undefined);
    shareClipboard.reset();
    action.reset();
  };
  const initialLoading = !lobby.hasLoaded && !lobby.error
    || profile.loading && !profile.data;
  const renderMobileRoom = (room: FugitiveRoom) => {
    const entry = roomEntry(room, { userID });
    const ownerProfile = roomOwnerProfile(room);
    const progressTotal = room.progressTotal ?? 42;
    const progressCurrent = Math.min(
      progressTotal,
      Math.max(0, room.progressCurrent ?? room.highestRevealed ?? 0),
    );
    return <GameRoomCard key={room.roomID} roomID={room.roomID}
      ownerName={ownerProfile.name} ownerAvatar={<ProfileMonogram profile={{ name: ownerProfile.name, avatar: ownerProfile.avatar }} />}
      playerCount={room.roomPlayer.length} maxPlayers={room.maxPlayers}
      privateRoom={room.visibility === 'private'}
      status={room.status === 'match' ? '等待入座' : room.status === 'end' ? '已结束' : '对局中'}
      progress={{ current: progressCurrent, total: progressTotal, label: '逃亡进度', description: `最高公开 ${room.highestRevealed ?? progressCurrent}` }}
      actionLabel={entry.label} actionAriaLabel={`${entry.label} ${room.roomID}`}
      actionDisabled={!entry.allowed} onEnter={() => enter(room)} />;
  };


{
    return <AppShell title="游戏大厅" profile={profile.data}>
      <>{initialLoading
        ? <FugitiveLoading description="正在同步追逃房间与在线玩家" />
        : <GameLobbyPage heroDecoration={<> <div className="hero-label"><span>THE MIDNIGHT RUN</span>
            <span>一 场 没 有 回 头 路 的 追 逐</span></div> </>}
          eyebrow="A TWO-PLAYER GAME OF CAT & MOUSE"
          title={<>下一步，<br />让他猜。</>}
          description="一个制造谜题，一个追寻答案。在这座不眠的城市，谁能走在前面？"
          media={<img src={ART.hero} alt="午夜城市与高架铁路，追逃主题插画" />}
          caption="THE MIDNIGHT RUN"
          facts={[
            { icon: <Users />, value: '2', label: '位玩家' },
            { icon: <Clock3 />, value: '10–20', label: '分钟' },
            { icon: <Layers />, value: '43', label: '张地点牌' },
          ]}
          browserEyebrow="TAKE YOUR SIDE"
          browserTitle="找一个对手，开一场追逐。"
          roomCount={`${lobby.rooms.length} 个可见房间`}
          filters={[
            { value: 'all', label: '全部房间' },
            { value: 'joinable', label: '可加入' },
            { value: 'playing', label: '对局中' },
          ]}
          filter={lobby.filter}
          onFilterChange={lobby.setFilter}
          query={lobby.query}
          onQueryChange={lobby.setQuery}
          rooms={lobby.filteredRooms}
          renderRoom={renderMobileRoom}
          onCreate={openCreate}
          onShare={() => {
            shareClipboard.reset();
            setPanel('share');
          }}
          joinCode={code}
          onJoinCodeChange={value => {
            setCode(value);
            setFoundRoom(undefined);
            action.reset();
          }}
          onJoin={() => void find()}
          joinDescription={null}
          error={lobby.error && <p className="notice">{lobby.error}
            <button className="text-button" type="button"
              onClick={lobby.refresh}>重试</button>
          </p>} desktopAside={<><section className="lobby-profile">
            <div className="lobby-profile-head">
              <ProfileMonogram profile={profile.data} className="profile-monogram-small" />
              <div><small>欢迎回来，城市追踪者</small>
                <h3>{profile.data?.name || '玩家'}</h3></div><Check size={16} />
            </div>
            <div className="lobby-profile-stats">
              <span><b>{stats.data?.totalGames ?? '—'}</b>完成对局</span>
              <span><b>{stats.data?.wins ?? '—'}</b>获胜</span>
              <span><b>{stats.data ? `${Math.round(stats.data.winRate * 100)}%` : '—'}</b>胜率</span>
            </div>
            <Link className="text-button full" to="/game/fugitive/me">
              我的追逃档案<ArrowRight size={15} /></Link>
          </section><Link className="learning-card" to="/game/fugitive/guide"><div>
            <Eyebrow>BEFORE YOUR FIRST MOVE</Eyebrow><h3>先读懂，再看穿。</h3>
            <p>3 分钟，学会你的第一场追逐。</p>
            <b>查看指南<ArrowRight size={14} /></b>
          </div><BookOpen size={40} strokeWidth={1.2} /></Link></>} />}</>
      {panel === 'create' && <GameMobileCreateRoomDialog
        description="选择房间的加入方式，创建后立即进入准备席。"
        visibility={visibility} onVisibilityChange={setVisibility}
        hint="午夜追缉 · 固定 2 人 · 每回合 120 秒"
        error={action.error && <p className="field-error"
          role="alert">{action.error}</p>}
        pending={action.pending} disabled={!profile.data}
        themeClassName={fugitiveDialogThemeClassName}
        onClose={close} onSubmit={() => void create()} />}
      {panel === 'share' && <GameMobileShareDialog gameName="Fugitive"
        url={FUGITIVE_PUBLIC_URL} color="#172c22" background="#eee8d8"
        themeClassName={fugitiveDialogThemeClassName} onClose={close} />}
      {panel === 'join' && <Modal title="通过房间号加入"
        kicker="FIND YOUR FRIENDS' TABLE" onClose={close}
        footer={<button className="button primary" type="button"
          disabled={action.pending || !code.trim()
            || !!foundRoom && !roomEntry(foundRoom, { userID }).allowed}
          onClick={() => foundRoom ? enter(foundRoom) : void find()}>
          {foundRoom ? roomEntry(foundRoom, { userID }).label : '查找房间'}
          <ArrowRight size={16} />
        </button>}>
        {action.error && <p className="field-error" role="alert">{action.error}</p>}
        {foundRoom && renderMobileRoom(foundRoom)}
      </Modal>}
    </AppShell>;
  }
}
