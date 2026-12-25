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
import { createCarcassonneRoom, lookupCarcassonneRoom } from '../../api/room';
import { AppShell, PlayerAvatar } from '../../components/AppShell';
import { explorer, hero } from '../../components/Artwork';
import { CarcassonneLoading } from '../../components/LoadingState';
import { useCarcassonneLobby } from '../../hooks/useCarcassonneLobby';
import type { CarcassonneRoom, Visibility } from '../../model/types';

const filters = [{ value: 'all', label: '全部' }, { value: 'joinable', label: '可加入' }, { value: 'playing', label: '对局中' }] as const;
const facts = [{ icon: <Users />, value: '2–5', label: '位建筑师' }, { icon: <Layers3 />, value: '72', label: '块地块' }, { icon: <BookOpen />, value: '经典', label: '城市与农田' }];
export default function Lobby() {
   const navigate = useNavigate(); const profile = useAsyncResource(getProfile); const lobby = useCarcassonneLobby();
  const [visibility, setVisibility] = useState<Visibility>('public');
  const enter = (room: CarcassonneRoom) => navigate(`/game/carcassonne/match?roomID=${encodeURIComponent(room.roomID)}`);
  const page = useGameLobbyPage({ initialPanel: new URLSearchParams(window.location.search).get('create') === '1' ? 'create' : undefined, initialDraft: 'public' as Visibility, createRoom: (_draft, signal) => createCarcassonneRoom(visibility, signal), enterCreated: created => navigate(`/game/carcassonne/match?roomID=${encodeURIComponent(created.roomID)}`), lookupRoom: lookupCarcassonneRoom, enterRoom: enter, canEnter: room => roomEntry(room, { userID: profile.data?.id ?? '' }).allowed });
  const state = lobby.error ? <Feedback error>牌桌暂时无法连接。<ActionButton onClick={lobby.refresh}>重新连接</ActionButton></Feedback> : undefined;
  const renderRoom = (room: CarcassonneRoom) => {
    const owner = roomOwnerProfile(room); const entry = roomEntry(room, { userID: profile.data?.id ?? '' });
    return <GameRoomCard key={room.roomID} roomID={room.roomID} ownerName={owner.name} ownerAvatar={<PlayerAvatar name={owner.name} avatar={owner.avatar} size={32} />} playerCount={room.roomPlayer.length} maxPlayers={room.maxPlayers} status={room.status === 'match' ? '等待入席' : '正在拼城'} privateRoom={room.visibility === 'private'} actionLabel={entry.label} actionDisabled={!entry.allowed} onEnter={() => enter(room)} progress={room.progressTotal && room.progressTotal > 0 ? { current: room.progressCurrent ?? 0, total: room.progressTotal, label: `${room.progressCurrent ?? 0} / ${room.progressTotal} 块地` } : undefined} />;
  };
  const loading = !lobby.hasLoaded && !lobby.error || profile.loading && !profile.data;
  return <AppShell title="拼城大厅" profile={profile.data}>{loading ? <CarcassonneLoading /> : <GameLobbyPage eyebrow="CARCASSONNE LANDSCAPE" title={<>一块地，<br />一个新世界。</>} description="拼接城墙、道路和农田，用七枚随从守住你的选择。和朋友一起连成一片风景。" media={<img src={hero} alt="原创法式微缩城镇" />} caption="ONE TILE. A NEW WORLD." facts={facts} browserEyebrow="YOUR NEXT TABLE" browserTitle="挑一张牌桌，开始拼城。" roomCount={`${lobby.rooms.length} 个可见房间`} filters={filters} filter={lobby.filter} onFilterChange={lobby.setFilter} query={lobby.query} onQueryChange={lobby.setQuery} rooms={lobby.filteredRooms} renderRoom={renderRoom} onCreate={() => page.open('create')} onShare={() => page.open('share')} joinCode={page.code} onJoinCodeChange={page.setCode} onJoin={() => { page.open('join'); void page.find(); }} error={state} footer={<small>GAMEBUS · CARCASSONNE LANDSCAPE</small>} desktopAside={<><section className="cc-lobby-guide"><header><div><small>BEFORE YOUR FIRST TILE</small><h2>拼地块，再派随从。</h2></div><img src={explorer} alt="原创随从探索者" /></header><p>城市接城市，道路接道路。随从只驻守无人占领的连通区域；完成后计分并收回。</p><Link to="/game/carcassonne/guide">先看玩法<ArrowRight size={16} /></Link></section></>} />}
    {page.panel === 'create' && <GameMobileCreateRoomDialog themeClassName="carcassonne-root" title="创建拼城牌桌" description="经典基础版 · 含农夫，含农夫，2–5 人准备后即可开局。" visibility={visibility} onVisibilityChange={setVisibility} hint="每手 60 秒，超时自动完成合法操作。" pending={page.action.pending} error={page.action.error && <Feedback error>{page.action.error}</Feedback>} onClose={page.close} onSubmit={() => void page.create()} />}
    {page.panel === 'share' && <GameMobileShareDialog themeClassName="carcassonne-root" gameName="Carcassonne · 卡卡颂" url={`${window.location.origin}/game/carcassonne`} color="#365442" background="#f7f5ee" onClose={page.close} />}
    {page.panel === 'join' && <GameRoomLookupDialog themeClassName="carcassonne-root" code={page.code} onCodeChange={page.setCode} room={page.foundRoom} userID={profile.data?.id ?? ''} pending={page.action.pending} error={page.action.error} onFind={() => void page.find()} onEnter={() => { page.enterFound(); }} onClose={page.closeLookup} renderAvatar={(name, avatar) => <PlayerAvatar name={name} avatar={avatar} size={36} />} />}
  </AppShell>;
}
