import { GameRoomLookupDialog } from '@/components/GameUI/GameLobbyControls';


import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { ArrowRight, BookOpen, Layers3, Users } from 'lucide-react';
import { GameMobileCreateRoomDialog, GameMobileShareDialog } from '@/components/GameUI/GamePublicMobile';
import { GameLobbyPage } from '@/components/GameUI/GamePublicPages';
import { GameRoomCard } from '@/components/GameUI/GameRoomCard';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { Feedback } from '@/components/GameUI/Panel';
import { getProfile } from '@/features/game-core/api/auth';
import { useGameLobbyPage } from '@/features/game-core/hooks/useGameLobbyPage';

import { roomEntry, roomOwnerProfile } from '@/features/game-core/model/room';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { createTicketToRideRoom, lookupTicketToRideRoom } from '../../api/room';
import { AppShell, PlayerAvatar } from '../../components/AppShell';
import { kit, hero } from '../../components/Artwork';
import { TicketToRideLoading } from '../../components/LoadingState';
import { useTicketToRideLobby } from '../../hooks/useTicketToRideLobby';
import type { TicketToRideRoom, Visibility } from '../../model/types';

const filters = [{ value: 'all', label: '全部' }, { value: 'joinable', label: '可加入' }, { value: 'playing', label: '对局中' }] as const;
const facts = [{ icon: <Users />, value: '2–5', label: '位旅人' }, { icon: <Layers3 />, value: '45', label: '节车厢' }, { icon: <BookOpen />, value: '经典', label: '基础版' }];
export default function Lobby() {
   const navigate = useNavigate(); const profile = useAsyncResource(getProfile); const lobby = useTicketToRideLobby();
  const [visibility, setVisibility] = useState<Visibility>('public');
  const enter = (room: TicketToRideRoom) => navigate(`/game/tickettoride/match?roomID=${encodeURIComponent(room.roomID)}`);
  const page = useGameLobbyPage({ initialPanel: new URLSearchParams(window.location.search).get('create') === '1' ? 'create' : undefined, initialDraft: 'public' as Visibility, createRoom: (_draft, signal) => createTicketToRideRoom(visibility, signal), enterCreated: created => navigate(`/game/tickettoride/match?roomID=${encodeURIComponent(created.roomID)}`), lookupRoom: lookupTicketToRideRoom, enterRoom: enter, canEnter: room => roomEntry(room, { userID: profile.data?.id ?? '' }).allowed });
  const state = lobby.error ? <Feedback error>铁路暂时无法连接。<ActionButton onClick={lobby.refresh}>重新连接</ActionButton></Feedback> : undefined;
  const renderRoom = (room: TicketToRideRoom) => {
    const owner = roomOwnerProfile(room); const entry = roomEntry(room, { userID: profile.data?.id ?? '' });
    return <GameRoomCard key={room.roomID} roomID={room.roomID} ownerName={owner.name} ownerAvatar={<PlayerAvatar name={owner.name} avatar={owner.avatar} size={32} />} playerCount={room.roomPlayer.length} maxPlayers={room.maxPlayers} status={room.status === 'match' ? '等待入席' : '正在旅程'} privateRoom={room.visibility === 'private'} actionLabel={entry.label} actionDisabled={!entry.allowed} onEnter={() => enter(room)} />;
  };
  const loading = !lobby.hasLoaded && !lobby.error || profile.loading && !profile.data;
  return <AppShell title="铁路大厅" profile={profile.data}>{loading ? <TicketToRideLoading /> : <GameLobbyPage eyebrow="TICKET TO RIDE · CLASSIC USA" title={<>从一张车票，<br />去你想去的远方。</>} description="收集火车牌，连接北美城市。每一段铁路，都让目的地更近一些。" media={<img src={hero} alt="原创蒸汽铁路" />} caption="ONE TICKET. A WORLD OF JOURNEYS." facts={facts} browserEyebrow="YOUR NEXT TABLE" browserTitle="找到房间，一起出发。" roomCount={`${lobby.rooms.length} 个可见房间`} filters={filters} filter={lobby.filter} onFilterChange={lobby.setFilter} query={lobby.query} onQueryChange={lobby.setQuery} rooms={lobby.filteredRooms} renderRoom={renderRoom} onCreate={() => page.open('create')} onShare={() => page.open('share')} joinCode={page.code} onJoinCodeChange={page.setCode} onJoin={() => { page.open('join'); void page.find(); }} error={state} footer={<small>GAMEBUS · TICKET TO RIDE · CLASSIC USA</small>} desktopAside={<><section className="tr-lobby-guide"><header><div><small>BEFORE YOU SET SAIL</small><h2>连接城市，收好车票。</h2></div><img src={kit} alt="原创旅行票夹" /></header><p>收集火车牌，修建铁路，完成私密目的地票。总分最高的旅人赢得这次旅程。</p><Link to="/game/tickettoride/guide">先看玩法<ArrowRight size={16} /></Link></section></>} />}
    {page.panel === 'create' && <GameMobileCreateRoomDialog themeClassName="tickettoride-root" title="创建铁路房间" description="经典经典美国版，2–5 人，支持 AI 旅人。" visibility={visibility} onVisibilityChange={setVisibility} hint="每手 120 秒。超时会完成当前合法操作。" pending={page.action.pending} error={page.action.error && <Feedback error>{page.action.error}</Feedback>} onClose={page.close} onSubmit={() => void page.create()} />}
    {page.panel === 'share' && <GameMobileShareDialog themeClassName="tickettoride-root" gameName="TicketToRide · 铁路之旅" url={`${window.location.origin}/game/tickettoride`} color="#102e5b" background="#fff3dc" onClose={page.close} />}
    {page.panel === 'join' && <GameRoomLookupDialog themeClassName="tickettoride-root" code={page.code} onCodeChange={page.setCode} room={page.foundRoom} userID={profile.data?.id ?? ''} pending={page.action.pending} error={page.action.error} onFind={() => void page.find()} onEnter={() => { page.enterFound(); }} onClose={page.closeLookup} renderAvatar={(name, avatar) => <PlayerAvatar name={name} avatar={avatar} size={36} />} />}
  </AppShell>;
}
