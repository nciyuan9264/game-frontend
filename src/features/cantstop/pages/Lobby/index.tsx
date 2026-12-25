

function HeroArt() {
  return <div className="cs-hero-art" aria-hidden="true">
    <svg viewBox="0 0 360 240" focusable="false">
      <path className="cs-hero-shadow" d="M44 190c58 26 189 26 260 2 16-6 20-16 8-25-42-31-194-35-259-8-22 9-27 22-9 31z" />
      <path className="cs-hero-board" d="M39 126c36-52 81-80 134-84 58-5 103 21 139 77 10 16 8 35-7 47-43 34-185 40-250 10-20-9-28-33-16-50z" />
      <path className="cs-hero-route" d="M80 142c18-23 36-38 55-45 18-8 37-8 57 1 23 9 42 28 58 56" />
      {[76, 104, 135, 169, 205, 239].map((x, index) =>
        <circle key={x} className={`cs-hero-step step-${index}`} cx={x} cy={151 - index * 8} r="8" />)}
      <path className="cs-hero-peak" d="M154 93l30-48 23 47 18-25 42 87H96l36-61 16 26z" />
      <path className="cs-hero-snow" d="M184 45l-10 32 12-8 10 19 11 4-23-47zM154 93l-12 32 23-18 16 26 11-11-38-29z" />
      <g className="cs-hero-dice">
        <rect x="226" y="50" width="37" height="37" rx="8" />
        <circle cx="237" cy="61" r="3" />
        <circle cx="252" cy="76" r="3" />
        <rect x="274" y="84" width="37" height="37" rx="8" />
        <circle cx="285" cy="95" r="3" />
        <circle cx="299" cy="95" r="3" />
        <circle cx="292" cy="110" r="3" />
      </g>
      <path className="cs-hero-flag" d="M203 44V21h31l-8 9 8 9h-31z" />
      <path className="cs-hero-pole" d="M203 21v57" />
    </svg>
  </div>;
}


import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Layers3, Users } from 'lucide-react';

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
import campArt from '../../assets/camp.webp';
import { createCantStopRoom, lookupCantStopRoom } from '../../api/room';
import { AppShell, Bull, PlayerAvatar } from '../../components/AppShell';

import { Dialog } from '../../components/Dialog';
import { CantStopLoading } from '../../components/LoadingState';
import { useCantStopLobby } from '../../hooks/useCantStopLobby';
import {
  CANTSTOP_PUBLIC_URL,
  roomEntry,
} from '../../model/adapters';
import type {
  LobbyFilter,
  CantStopRoom,
  Visibility,
} from '../../model/types';

const loadStats = () => getMyStats('cantstop');
const filters: Array<{ value: LobbyFilter; label: string }> = [
  { value: 'all', label: '全部房间' },
  { value: 'joinable', label: '可加入' },
  { value: 'playing', label: '对局中' },
];





export default function Lobby() {

  const navigate = useNavigate();
  const lobby = useCantStopLobby();
  const profile = useAsyncResource(getProfile);
  const stats = useAsyncResource(loadStats);
  const action = useLatestAsyncAction();
  const clipboard = useClipboardCopy();
  const [panel, setPanel] = useState<'create' | 'join' | 'share'>();
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [code, setCode] = useState('');
  const [found, setFound] = useState<CantStopRoom>();
  const userID = profile.data?.id ?? '';
  const identity = { userID };

  const enter = (room: CantStopRoom) => {
    if (roomEntry(room, identity).allowed) {
      navigate(`/game/cantstop/match?roomID=${encodeURIComponent(room.roomID)}`);
    }
  };
  const create = async () => {
    try {
      const room = await action.run(signal =>
        createCantStopRoom(visibility, signal));
      navigate(`/game/cantstop/match?roomID=${encodeURIComponent(room.roomID)}`);
    } catch { /* Shared action owns feedback. */ }
  };
  const find = async () => {
    if (!code.trim()) return;
    setFound(undefined);
    setPanel('join');
    try {
      setFound(await action.run(signal =>
        lookupCantStopRoom(code.trim(), signal)));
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
  const renderMobileRoom = (room: CantStopRoom) => {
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
        label: '登顶进度',
        description: `${room.progressCurrent ?? 0} / ${room.progressTotal ?? 0} 条路线`,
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
        ? <CantStopLoading />
        : <GameLobbyPage heroDecoration={<> <HeroArt /><span className="cs-hero-stamp"><small>THE SUMMIT</small>
          <Bull size={26} /><small>CLUB</small></span> </>}
          eyebrow="ONE MORE ROLL. ONE MORE SUMMIT."
          title={<>再高一点，<br />还是见好就收？</>}
          description="四枚骰子，三位攀登者。率先占领三条路线，就赢下这座山。"
          media={<img src={campArt} alt="山路、骰子与登顶旗帜" />}
          caption="THE SUMMIT CLUB"
          facts={[
            { icon: <Users />, value: '2–4', label: '人同桌' },
            { icon: <Layers3 />, value: '11', label: '条路线' },
            { icon: <Bull />, value: '3', label: '列获胜' },
          ]}
          browserEyebrow="PICK YOUR TABLE"
          browserTitle="找到山路，一起登顶。"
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
          </Feedback>} desktopAside={<><section className="cs-profile-card">
        <PlayerAvatar name={profile.data?.name ?? '山路玩家'}
          avatar={profile.data?.avatar} size={54} />
        <span>YOUR PLAYER CARD</span><h3>{profile.data?.name || '山路玩家'}</h3>
        <div><b>{stats.data?.totalGames ?? '—'}<small>对局</small></b>
          <b>{stats.data?.wins ?? '—'}<small>胜场</small></b>
          <b>{stats.data ? stats.data.avgScore.toFixed(1) : '—'}<small>平均占列</small></b></div>
        <Link to="/game/cantstop/me">查看我的牌局 <ArrowRight size={15} /></Link>
      </section><Link className="cs-guide-card" to="/game/cantstop/guide">
        <img src={campArt} alt="山路、骰子与登顶旗帜" />
        <span><BookOpen size={20} /><small>THE RULES, WITHOUT THE RULEBOOK</small>
          <h3>三分钟，读懂这座山。</h3>
          <b>查看玩法 <ArrowRight size={14} /></b></span>
      </Link></>} createDisabled={!profile.data} />}
      {panel === 'create' && <GameMobileCreateRoomDialog
        title="开一张新的山路牌桌"
        eyebrow="CREATE YOUR TABLE"
        description="经典规则、4 个固定席位和 60 秒阶段时限均已确定。"
        visibility={visibility} onVisibilityChange={setVisibility}
        hint="官方基础规则 · 2–4 人 · 公平 AI · 服务端权威骰子"
        error={action.error && <Feedback error>{action.error}</Feedback>}
        pending={action.pending} disabled={!profile.data}
        themeClassName="cantstop-root"
        onClose={close} onSubmit={() => void create()} />}
      {panel === 'share' && <GameMobileShareDialog gameName="CAN'T STOP"
        url={CANTSTOP_PUBLIC_URL} color="#b95532" background="#f7f5ef"
        themeClassName="cantstop-root" onClose={close} />}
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
