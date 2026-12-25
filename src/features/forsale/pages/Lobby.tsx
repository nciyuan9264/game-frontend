



import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Clock3, Gavel, Users } from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameMobileCreateRoomDialog, GameMobileShareDialog } from '@/components/GameUI/GamePublicMobile';
import { GameLobbyPage } from '@/components/GameUI/GamePublicPages';
import { GameRoomCard } from '@/components/GameUI/GameRoomCard';

import { ResponsiveDialog } from '@/components/GameUI/ResponsiveDialog';
import { Feedback } from '@/components/GameUI/Panel';
import { getProfile } from '@/features/game-core/api/auth';
import { getMyStats } from '@/features/game-core/api/history';
import { useClipboardCopy } from '@/features/game-core/hooks/useClipboardCopy';
import { useLatestAsyncAction } from '@/features/game-core/hooks/useLatestAsyncAction';

import { roomOwnerProfile } from '@/features/game-core/model/room';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import {
  createForSaleRoom,
  lookupForSaleRoom,
} from '../api/room';
import neighborhood from '../assets/neighborhood.webp';
import sold from '../assets/sold.webp';
import { AppShell } from '../components/AppShell';
import { PlayerAvatar } from '../components/GamePieces';
import { ForSaleLoading } from '../components/LoadingState';
import { useForSaleLobby } from '../hooks/useForSaleLobby';
import {
  FORSALE_PUBLIC_URL,
  roomEntry,
} from '../model/adapters';
import type {
  ForSaleRoom,
  LobbyFilter,
  Visibility,
} from '../model/types';

const loadStats = () => getMyStats('forsale');
const filters: Array<{ value: LobbyFilter; label: string }> = [
  { value: 'all', label: '全部房间' },
  { value: 'joinable', label: '可加入' },
  { value: 'playing', label: '对局中' },
];



export default function Lobby() {

  const navigate = useNavigate();
  const lobby = useForSaleLobby();
  const profile = useAsyncResource(getProfile);
  const stats = useAsyncResource(loadStats);
  const action = useLatestAsyncAction();
  const clipboard = useClipboardCopy();
  const [panel, setPanel] = useState<'create' | 'join' | 'share'>();
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [code, setCode] = useState('');
  const [found, setFound] = useState<ForSaleRoom>();
  const userID = profile.data?.id ?? '';
  const enter = (room: ForSaleRoom) => {
    if (roomEntry(room, { userID }).allowed) {
      navigate(`/game/forsale/match?roomID=${encodeURIComponent(room.roomID)}`);
    }
  };
  const create = async () => {
    try {
      const room = await action.run(signal =>
        createForSaleRoom(visibility, signal));
      navigate(`/game/forsale/match?roomID=${encodeURIComponent(room.roomID)}`);
    } catch { /* Shared action owns feedback. */ }
  };
  const find = async () => {
    if (!code.trim()) return;
    setFound(undefined);
    try {
      setFound(await action.run(signal =>
        lookupForSaleRoom(code.trim(), signal)));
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
  const renderMobileRoom = (room: ForSaleRoom) => {
    const entry = roomEntry(room, { userID });
    const ownerProfile = roomOwnerProfile(room);
    return <GameRoomCard key={room.roomID}
      roomID={room.roomID}
      ownerName={ownerProfile.name}
      ownerAvatar={<PlayerAvatar name={ownerProfile.name}
        avatar={ownerProfile.avatar} size={32} />}
      playerCount={room.roomPlayer.length}
      maxPlayers={room.maxPlayers}
      status={room.status === 'match' ? '等待入席' : '拍卖进行中'}
      progress={{
        current: room.progressCurrent ?? 0,
        total: room.progressTotal ?? 0,
        label: '拍卖进度',
        description: `${room.progressCurrent ?? 0} / ${room.progressTotal ?? 0} 个阶段`,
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
        ? <ForSaleLoading />
        : <GameLobbyPage heroDecoration={<> <small>THE SUNDAY AUCTION / ONLINE</small> </>}
          eyebrow="A LITTLE BID. A BIG DEAL."
          title={<>好房在手，<br />好戏开场。</>}
          description="从小屋到庄园，眼光比运气更重要。买得聪明，卖得漂亮。"
          media={<img src={neighborhood} alt="阳光下等待拍卖的周末街区" />}
          caption="THE SUNDAY AUCTION / ONLINE"
          facts={[
            { icon: <Users />, value: '3–6', label: '位玩家' },
            { icon: <Clock3 />, value: '20–30', label: '分钟' },
            { icon: <Gavel />, value: '2', label: '个阶段' },
          ]}
          browserEyebrow="FIND YOUR TABLE"
          browserTitle="找到房间，一起开场。"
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
          onJoin={() => {
            setPanel('join');
            void find();
          }}
          joinDescription="输入完整房间号，找到朋友的桌。"
          error={lobby.error && <Feedback error>{lobby.error}
            <ActionButton onClick={lobby.refresh}>重试</ActionButton>
          </Feedback>} desktopAside={<><section className="fs-player-card">
        <PlayerAvatar name={profile.data?.name ?? '周末买家'}
          avatar={profile.data?.avatar} size={58} />
        <span className="fs-eyebrow">YOUR PLAYER CARD</span>
        <h3>{profile.data?.name || '周末买家'}</h3>
        <div><b>{stats.data?.totalGames ?? '—'}<small>完成对局</small></b>
          <b>{stats.data?.wins ?? '—'}<small>第一名</small></b>
          <b>{stats.data ? stats.data.avgScore.toFixed(0) : '—'}
            <small>平均财富</small></b></div>
        <Link to="/game/forsale/me">查看我的成交档案<ArrowRight size={14} /></Link>
      </section><section className="fs-guide-card"><img src={sold} alt="" /><div>
        <span className="fs-eyebrow">THE ART OF A GOOD DEAL</span>
        <h3>不是最贵的房子，<br />而是最好的买卖。</h3>
        <Link to="/game/forsale/guide">查看玩法<ArrowRight size={14} /></Link>
      </div></section></>} createDisabled={!profile.data} />}
      {panel === 'create' && <GameMobileCreateRoomDialog
        description="选择房间公开范围；实际开局人数决定金币和轮数。"
        visibility={visibility} onVisibilityChange={setVisibility}
        hint="3–6 人经典新版 · 60 秒操作时限"
        error={action.error && <Feedback error>{action.error}</Feedback>}
        pending={action.pending} disabled={!profile.data}
        themeClassName="forsale-root"
        onClose={close} onSubmit={() => void create()} />}
      {panel === 'share' && <GameMobileShareDialog gameName="For Sale"
        url={FORSALE_PUBLIC_URL} color="#294f43" background="#f7f4ec"
        themeClassName="forsale-root" onClose={close} />}
      {panel === 'join' && <ResponsiveDialog title="通过房间号加入"
        eyebrow="FIND YOUR FRIENDS' TABLE" onClose={close}
        themeClassName="forsale-root"
        footer={<ActionButton variant="primary" pending={action.pending}
          disabled={!code.trim() || !!found
            && !roomEntry(found, { userID }).allowed}
          onClick={() => found ? enter(found) : void find()}>
          {found ? roomEntry(found, { userID }).label : '查找房间'}
          <ArrowRight size={16} />
        </ActionButton>}>
        {action.error && <Feedback error>{action.error}</Feedback>}
        {found && renderMobileRoom(found)}
      </ResponsiveDialog>}
    </AppShell>;
  }
}
