



import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Layers3, Users } from 'lucide-react';

import { GameMobileCreateRoomDialog, GameMobileShareDialog } from '@/components/GameUI/GamePublicMobile';
import { GameLobbyPage } from '@/components/GameUI/GamePublicPages';
import { GameRoomCard } from '@/components/GameUI/GameRoomCard';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { Feedback } from '@/components/GameUI/Panel';
import { getProfile } from '@/features/game-core/api/auth';
import { getMyStats } from '@/features/game-core/api/history';
import { useClipboardCopy } from '@/features/game-core/hooks/useClipboardCopy';
import { useLatestAsyncAction } from '@/features/game-core/hooks/useLatestAsyncAction';

import { roomOwnerProfile } from '@/features/game-core/model/room';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { createSixNimmtRoom, lookupSixNimmtRoom } from '../../api/room';
import { AppShell, Bull, PlayerAvatar } from '../../components/AppShell';

import { Dialog } from '../../components/Dialog';
import { SixNimmtLoading } from '../../components/LoadingState';
import { useSixNimmtLobby } from '../../hooks/useSixNimmtLobby';
import {
  SIXNIMMT_PUBLIC_URL,
  roomEntry,
} from '../../model/adapters';
import type {
  LobbyFilter,
  SixNimmtRoom,
  Visibility,
} from '../../model/types';
import hero from '../../assets/hero.webp';

const loadStats = () => getMyStats('sixnimmt');
const filters: Array<{ value: LobbyFilter; label: string }> = [
  { value: 'all', label: '全部房间' },
  { value: 'joinable', label: '可加入' },
  { value: 'playing', label: '对局中' },
];



export default function Lobby() {

  const navigate = useNavigate();
  const lobby = useSixNimmtLobby();
  const profile = useAsyncResource(getProfile);
  const stats = useAsyncResource(loadStats);
  const action = useLatestAsyncAction();
  const clipboard = useClipboardCopy();
  const [panel, setPanel] = useState<'create' | 'join' | 'share'>();
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [code, setCode] = useState('');
  const [found, setFound] = useState<SixNimmtRoom>();
  const userID = profile.data?.id ?? '';
  const identity = { userID };

  const enter = (room: SixNimmtRoom) => {
    if (roomEntry(room, identity).allowed) {
      navigate(`/game/sixnimmt/match?roomID=${encodeURIComponent(room.roomID)}`);
    }
  };
  const create = async () => {
    try {
      const room = await action.run(signal =>
        createSixNimmtRoom(visibility, signal));
      navigate(`/game/sixnimmt/match?roomID=${encodeURIComponent(room.roomID)}`);
    } catch { /* Shared action owns feedback. */ }
  };
  const find = async () => {
    if (!code.trim()) return;
    setFound(undefined);
    setPanel('join');
    try {
      setFound(await action.run(signal =>
        lookupSixNimmtRoom(code.trim(), signal)));
    } catch { /* Shared action owns feedback. */ }
  };
  const close = () => {
    if (action.pending) return;
    setPanel(undefined);
    setFound(undefined);
    action.reset();
    clipboard.reset();
  };
  const initialLoading = !lobby.hasLoaded && !lobby.error
    || profile.loading && !profile.data;
  const renderMobileRoom = (room: SixNimmtRoom) => {
    const entry = roomEntry(room, identity);
    const ownerProfile = roomOwnerProfile(room);
    return <GameRoomCard key={room.roomID}
      roomID={room.roomID}
      ownerName={ownerProfile.name}
      ownerAvatar={<PlayerAvatar name={ownerProfile.name}
        avatar={ownerProfile.avatar} size={32} />}
      playerCount={room.roomPlayer.length}
      maxPlayers={room.maxPlayers}
      status={room.status === 'match' ? '等待入席' : '牌局进行中'}
      progress={{
        current: room.progressCurrent ?? 0,
        total: room.progressTotal ?? 0,
        label: '罚分进度',
        description: `罚分 ${room.progressCurrent ?? 0} / ${room.progressTotal ?? 0}`,
      }}
      privateRoom={room.visibility === 'private'}
      actionLabel={entry.label}
      actionDisabled={!entry.allowed}
      onEnter={() => enter(room)}
    />;
  };


{
    return <AppShell title="游戏大厅" profile={profile.data}>
      {initialLoading
        ? <SixNimmtLoading />
        : <GameLobbyPage heroDecoration={<> <span className="sn-hero-stamp"><small>LESS IS</small>
          <Bull size={26} /><small>MORE FUN</small></span> </>}
          eyebrow="A LITTLE BLUFF. A LOT OF FUN."
          title={<>别做第六个。<br />让牛头，去别人家。</>}
          description="所有人同时出牌，再从小到大入列。看清牌桌，也猜中对手的下一步。"
          media={<img src={hero} alt="橙色小牛站在数字牌组成的牧场中" />}
          caption="LESS IS MORE FUN"
          facts={[
            { icon: <Users />, value: '2–10', label: '人同桌' },
            { icon: <Layers3 />, value: '104', label: '张数字牌' },
            { icon: <Bull />, value: '66', label: '分制' },
          ]}
          browserEyebrow="PICK YOUR TABLE"
          browserTitle="找到牌桌，一起躲牛。"
          roomCount={`${lobby.rooms.length} 个可见房间`}
          filters={filters}
          filter={lobby.filter}
          onFilterChange={lobby.setFilter}
          query={lobby.query}
          onQueryChange={lobby.setQuery}
          rooms={lobby.filteredRooms}
          renderRoom={renderMobileRoom}
          onCreate={() => {
            setVisibility('public');
            action.reset();
            setPanel('create');
          }}
          onShare={() => setPanel('share')}
          joinCode={code}
          onJoinCodeChange={value => {
            setCode(value);
            setFound(undefined);
            action.reset();
          }}
          onJoin={() => void find()}
          joinDescription="输入完整房间号，直接回到那张牌桌。"
          error={lobby.error && <Feedback error>{lobby.error}
            <ActionButton onClick={lobby.refresh}>重试</ActionButton>
          </Feedback>} desktopAside={<><section className="sn-profile-card">
        <PlayerAvatar name={profile.data?.name ?? '牧场玩家'}
          avatar={profile.data?.avatar} size={54} />
        <span>YOUR PLAYER CARD</span><h3>{profile.data?.name || '牧场玩家'}</h3>
        <div><b>{stats.data?.totalGames ?? '—'}<small>对局</small></b>
          <b>{stats.data?.wins ?? '—'}<small>胜场</small></b>
          <b>{stats.data ? stats.data.avgScore.toFixed(1) : '—'}<small>平均牛头</small></b></div>
        <Link to="/game/sixnimmt/me">查看我的牌局 <ArrowRight size={15} /></Link>
      </section></>} createDisabled={!profile.data} />}
      {panel === 'create' && <GameMobileCreateRoomDialog
        title="开一张新的牧场牌桌"
        eyebrow="CREATE YOUR TABLE"
        description="经典 66 分制、10 个固定席位和 60 秒阶段时限均已确定。"
        visibility={visibility} onVisibilityChange={setVisibility}
        hint="官方基础规则 · 2–10 人 · 公平 AI · 服务端权威洗牌"
        error={action.error && <Feedback error>{action.error}</Feedback>}
        pending={action.pending} disabled={!profile.data}
        themeClassName="sixnimmt-root"
        onClose={close} onSubmit={() => void create()} />}
      {panel === 'share' && <GameMobileShareDialog gameName="6 nimmt!"
        url={SIXNIMMT_PUBLIC_URL} color="#b95532" background="#f7f5ef"
        themeClassName="sixnimmt-root" onClose={close} />}
      {panel === 'join' && <Dialog title="通过房间号加入"
        eyebrow="FIND YOUR FRIENDS' TABLE" onClose={close}
        footer={<ActionButton variant="primary" pending={action.pending}
          disabled={!code.trim() || !!found && !roomEntry(found, identity).allowed}
          onClick={() => found ? enter(found) : void find()}>
          {found ? roomEntry(found, identity).label : '查找房间'}
          <ArrowRight size={16} />
        </ActionButton>}>
        {action.error && <Feedback error>{action.error}</Feedback>}
        {found && renderMobileRoom(found)}
      </Dialog>}
    </AppShell>;
  }
}
