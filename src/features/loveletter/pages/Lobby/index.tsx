



import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Heart, Mail, Users } from 'lucide-react';

import { GameMobileCreateRoomDialog, GameMobileShareDialog } from '@/components/GameUI/GamePublicMobile';
import { GameLobbyPage } from '@/components/GameUI/GamePublicPages';
import { GameRoomCard } from '@/components/GameUI/GameRoomCard';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { Feedback } from '@/components/GameUI/Panel';
import { getProfile } from '@/features/game-core/api/auth';
import { useClipboardCopy } from '@/features/game-core/hooks/useClipboardCopy';
import { useLatestAsyncAction } from '@/features/game-core/hooks/useLatestAsyncAction';

import { roomOwnerProfile } from '@/features/game-core/model/room';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { createLoveLetterRoom, lookupLoveLetterRoom } from '../../api/room';
import { AppShell, PlayerAvatar } from '../../components/AppShell';

import { Dialog } from '../../components/Dialog';
import { LoveLetterLoading } from '../../components/LoadingState';
import { useLoveLetterLobby } from '../../hooks/useLoveLetterLobby';
import {
  LOVELETTER_PUBLIC_URL,
  roomEntry,
} from '../../model/adapters';
import type {
  LobbyFilter,
  LoveLetterRoom,
  Visibility,
} from '../../model/types';
import hero from '../../assets/hero.webp';
const filters: Array<{ value: LobbyFilter; label: string }> = [
  { value: 'all', label: '全部房间' },
  { value: 'joinable', label: '可加入' },
  { value: 'playing', label: '对局中' },
];



export default function Lobby() {

  const navigate = useNavigate();
  const lobby = useLoveLetterLobby();
  const profile = useAsyncResource(getProfile);
  const action = useLatestAsyncAction();
  const clipboard = useClipboardCopy();
  const [panel, setPanel] = useState<'create' | 'join' | 'share'>();
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [code, setCode] = useState('');
  const [found, setFound] = useState<LoveLetterRoom>();
  const userID = profile.data?.id ?? '';
  const identity = { userID };

  const enter = (room: LoveLetterRoom) => {
    if (roomEntry(room, identity).allowed) {
      navigate(`/game/loveletter/match?roomID=${encodeURIComponent(room.roomID)}`);
    }
  };
  const create = async () => {
    try {
      const room = await action.run(signal =>
        createLoveLetterRoom(visibility, signal));
      navigate(`/game/loveletter/match?roomID=${encodeURIComponent(room.roomID)}`);
    } catch { /* Shared action owns feedback. */ }
  };
  const find = async () => {
    if (!code.trim()) return;
    setFound(undefined);
    setPanel('join');
    try {
      setFound(await action.run(signal =>
        lookupLoveLetterRoom(code.trim(), signal)));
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
  const renderMobileRoom = (room: LoveLetterRoom) => {
    const entry = roomEntry(room, identity);
    const ownerProfile = roomOwnerProfile(room);
    return <GameRoomCard key={room.roomID}
      roomID={room.roomID}
      ownerName={ownerProfile.name}
      ownerAvatar={<PlayerAvatar name={ownerProfile.name}
        avatar={ownerProfile.avatar} size={32} />}
      playerCount={room.roomPlayer.length}
      maxPlayers={room.maxPlayers}
      status={room.status === 'match' ? '等待入席' : '正在传信'}
      progress={{
        current: room.progressCurrent ?? 0,
        total: room.progressTotal ?? 0,
        label: '好感进度',
        description: `好感 ${room.progressCurrent ?? 0} / ${room.progressTotal ?? 0}`,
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
        ? <LoveLetterLoading />
        : <GameLobbyPage heroDecoration={<> <small>PALM LETTER / THE QUIET COURT</small> </>}
          eyebrow="A LETTER. A LITTLE INTRIGUE."
          title={<>一封密信，<br />几分心计。</>}
          description="摸一张，打出一张。在猜测与试探之间，让心意抵达终点。"
          media={<img src={hero} alt="信件、玫瑰与宫廷角色" />}
          caption="PALM LETTER / THE QUIET COURT"
          facts={[
            { icon: <Users />, value: '2–6', label: '位玩家' },
            { icon: <Mail />, value: '21', label: '张角色牌' },
            { icon: <Heart />, value: '6 / 5 / 4 / 3', label: '好感目标' },
          ]}
          browserEyebrow="FIND YOUR COURT"
          browserTitle="找到房间，一起传信。"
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
          joinDescription="输入完整房间号，找到朋友的庭院。"
          error={lobby.error && <Feedback error>{lobby.error}
            <ActionButton onClick={lobby.refresh}>重试</ActionButton>
          </Feedback>} createDisabled={!profile.data} />}
      {panel === 'create' && <GameMobileCreateRoomDialog
        title="开启一封新的密信"
        eyebrow="CREATE YOUR NEXT COURT"
        description="选择房间公开范围。实际开局人数决定本场好感目标。"
        visibility={visibility} onVisibilityChange={setVisibility}
        hint="21 张牌官方新版 · 2–6 人 · 60 秒阶段时限"
        error={action.error && <Feedback error>{action.error}</Feedback>}
        pending={action.pending} disabled={!profile.data}
        themeClassName="loveletter-root"
        onClose={close} onSubmit={() => void create()} />}
      {panel === 'share' && <GameMobileShareDialog gameName="掌心密信"
        url={LOVELETTER_PUBLIC_URL} color="#793b48" background="#f7f0e5"
        themeClassName="loveletter-root" onClose={close} />}
      {panel === 'join' && <Dialog title="通过房间号加入"
        eyebrow="FIND YOUR FRIENDS' COURT" onClose={close}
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
