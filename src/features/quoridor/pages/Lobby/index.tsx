

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, BrickWall, Grid3X3, Users } from 'lucide-react';

import { GameMobileCreateRoomDialog, GameMobileShareDialog } from '@/components/GameUI/GamePublicMobile';
import { GameLobbyPage } from '@/components/GameUI/GamePublicPages';
import { GameRoomCard } from '@/components/GameUI/GameRoomCard';
import { getProfile } from '@/features/game-core/api/auth';
import { getMyStats } from '@/features/game-core/api/history';
import { useClipboardCopy } from '@/features/game-core/hooks/useClipboardCopy';
import { roomOwnerProfile } from '@/features/game-core/model/room';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useLatestAsyncAction } from '@/features/game-core/hooks/useLatestAsyncAction';

import { ActionButton } from '@/components/GameUI/ActionButton';
import { Feedback } from '@/components/GameUI/Panel';
import { createQuoridorRoom, lookupQuoridorRoom } from '../../api/room';
import { AppShell, PlayerAvatar } from '../../components/AppShell';
import { QuoridorStillLife } from '../../components/Artwork';
import { Dialog } from '../../components/Dialog';
import { QuoridorLoading } from '../../components/LoadingState';
import { useQuoridorLobby } from '../../hooks/useQuoridorLobby';
import { QUORIDOR_PUBLIC_URL, roomEntry } from '../../model/adapters';
import type { LobbyFilter, Visibility, QuoridorRoom } from '../../model/types';
import rootStyles from '../../styles/root.module.less';
import styles from './index.module.less';

const loadStats = () => getMyStats('quoridor');
const roomFilters: Array<{ value: LobbyFilter; label: string }> = [
  { value: 'all', label: '全部' },
  { value: 'joinable', label: '可加入' },
  { value: 'playing', label: '对局中' },
];





export default function Lobby() {

  const navigate = useNavigate();
  const lobby = useQuoridorLobby();
  const profile = useAsyncResource(getProfile);
  const stats = useAsyncResource(loadStats);
  const action = useLatestAsyncAction();
  const [panel, setPanel] = useState<'create' | 'join' | 'share'>();
  const shareClipboard = useClipboardCopy();
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [code, setCode] = useState('');
  const [foundRoom, setFoundRoom] = useState<QuoridorRoom>();
  const userID = profile.data?.id ?? '';
  const identity = { userID };

  const enter = (room: QuoridorRoom) => {
    if (roomEntry(room, identity).allowed) {
      navigate(`/game/quoridor/match?roomID=${encodeURIComponent(room.roomID)}`);
    }
  };
  const create = async () => {
    try {
      const room = await action.run(signal => createQuoridorRoom(visibility, signal));
      navigate(`/game/quoridor/match?roomID=${encodeURIComponent(room.roomID)}`);
    } catch { /* Shared action owns the error state. */ }
  };
  const find = async () => {
    if (!code.trim()) return;
    setFoundRoom(undefined);
    setPanel('join');
    try {
      setFoundRoom(await action.run(signal => lookupQuoridorRoom(code.trim(), signal)));
    } catch { /* Shared action owns the error state. */ }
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
  const renderMobileRoom = (room: QuoridorRoom) => {
    const entry = roomEntry(room, identity);
    const ownerProfile = roomOwnerProfile(room);
    return <GameRoomCard key={room.roomID}
      roomID={room.roomID}
      ownerName={ownerProfile.name}
      ownerAvatar={<PlayerAvatar name={ownerProfile.name}
        avatar={ownerProfile.avatar} size={32} />}
      playerCount={room.roomPlayer.length}
      maxPlayers={room.maxPlayers}
      status={room.status === 'match' ? '等待落座' : '对局中'}
      privateRoom={room.visibility === 'private'}
      actionLabel={entry.label}
      actionDisabled={!entry.allowed}
      onEnter={() => enter(room)}
    />;
  };


{
    return <AppShell title="对局大厅" profile={profile.data}>
      {initialLoading
        ? <QuoridorLoading description="正在同步棋室与在线棋手" />
        : <GameLobbyPage
          eyebrow="THE QUIET COLLECTION / 03"
          title={<>路不止一条，<br />终点只有一个。</>}
          description="移动一步，或落下一道墙。在九乘九的棋盘上，为自己找到最短的路。"
          media={<QuoridorStillLife />}
          caption="QUORIDOR / THE QUIET COLLECTION"
          facts={[
            { icon: <Users />, value: '2', label: '位棋手' },
            { icon: <Grid3X3 />, value: '9 × 9', label: '经典棋盘' },
            { icon: <BrickWall />, value: '10', label: '道围墙 / 人' },
          ]}
          browserEyebrow="TAKE YOUR NEXT STEP"
          browserTitle="挑一条路，慢慢走。"
          roomCount={`${lobby.rooms.length} 个可见房间`}
          filters={roomFilters}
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
          joinDescription="输入完整房间号，找到朋友的棋室。"
          error={lobby.error && <Feedback error>{lobby.error}
            <ActionButton onClick={lobby.refresh}>重试</ActionButton>
          </Feedback>} desktopAside={<><section className={styles.profile}>
        <PlayerAvatar name={profile.data?.name ?? '棋手'} avatar={profile.data?.avatar} size={48} />
        <span>欢迎回来</span><h3>{profile.data?.name || '棋手'}</h3>
        <div><b>{stats.data?.totalGames ?? '—'}<small>对局</small></b>
          <b>{stats.data?.wins ?? '—'}<small>胜场</small></b>
          <b>{stats.data ? `${Math.round(stats.data.winRate * 100)}%` : '—'}<small>胜率</small></b></div>
        <Link to="/game/quoridor/me">查看我的棋谱 <ArrowRight size={15} /></Link></section><Link className={styles.guide} to="/game/quoridor/guide"><BookOpen size={34} /><div>
          <span>THE QUORIDOR HANDBOOK</span><h3>先读路，再启程。</h3><b>开始了解 <ArrowRight size={14} /></b></div></Link></>} createDisabled={!profile.data} />}
      {panel === 'create' && <GameMobileCreateRoomDialog
        title="为两个人，开一局。"
        eyebrow="A TABLE FOR TWO"
        description="选择其他棋手如何找到这间棋室。"
        visibility={visibility} onVisibilityChange={setVisibility}
        hint="身份、回合、移动与围墙合法性均由服务端验证。"
        facts={<dl><div><dt>席位</dt><dd>固定 2 人</dd></div>
          <div><dt>规则</dt><dd>经典步步为营</dd></div></dl>}
        error={action.error && <Feedback error>{action.error}</Feedback>}
        pending={action.pending} disabled={!profile.data}
        themeClassName={rootStyles.root}
        onClose={close} onSubmit={() => void create()} />}
      {panel === 'share' && <GameMobileShareDialog gameName="Quoridor"
        url={QUORIDOR_PUBLIC_URL} color="#60454b" background="#fffaf3"
        themeClassName={rootStyles.root} onClose={close} />}
      {panel === 'join' && <Dialog title="对面已经留好了位置？"
        eyebrow="ENTER THE QUIET ROOM" onClose={close}
        footer={<ActionButton variant="primary" pending={action.pending}
          disabled={!code.trim()}
          onClick={() => foundRoom ? enter(foundRoom) : void find()}>
          {foundRoom ? roomEntry(foundRoom, identity).label : '查找棋室'}
          <ArrowRight size={16} />
        </ActionButton>}>
        {action.error && <Feedback error>{action.error}</Feedback>}
        {foundRoom && renderMobileRoom(foundRoom)}
      </Dialog>}
    </AppShell>;
  }
}
