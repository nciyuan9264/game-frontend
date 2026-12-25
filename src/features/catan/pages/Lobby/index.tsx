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
import { createCatanRoom, lookupCatanRoom } from '../../api/room';
import { AppShell, PlayerAvatar } from '../../components/AppShell';
import { bird, hero } from '../../components/Artwork';
import { CatanLoading } from '../../components/LoadingState';
import { useCatanLobby } from '../../hooks/useCatanLobby';
import type { CatanRoom, Visibility } from '../../model/types';

const filters = [{ value: 'all', label: '全部' }, { value: 'joinable', label: '可加入' }, { value: 'playing', label: '对局中' }] as const;
const facts = [{ icon: <Users />, value: '3–4', label: '位船员' }, { icon: <Layers3 />, value: '10', label: '分获胜' }, { icon: <BookOpen />, value: '经典', label: '基础版' }];
export default function Lobby() {
   const navigate = useNavigate(); const profile = useAsyncResource(getProfile); const lobby = useCatanLobby();
  const [visibility, setVisibility] = useState<Visibility>('public');
  const enter = (room: CatanRoom) => navigate(`/game/catan/match?roomID=${encodeURIComponent(room.roomID)}`);
  const page = useGameLobbyPage({ initialPanel: new URLSearchParams(window.location.search).get('create') === '1' ? 'create' : undefined, initialDraft: 'public' as Visibility, createRoom: (_draft, signal) => createCatanRoom(visibility, signal), enterCreated: created => navigate(`/game/catan/match?roomID=${encodeURIComponent(created.roomID)}`), lookupRoom: lookupCatanRoom, enterRoom: enter, canEnter: room => roomEntry(room, { userID: profile.data?.id ?? '' }).allowed });
  const state = lobby.error ? <Feedback error>海岛暂时无法连接。<ActionButton onClick={lobby.refresh}>重新连接</ActionButton></Feedback> : undefined;
  const renderRoom = (room: CatanRoom) => {
    const owner = roomOwnerProfile(room); const entry = roomEntry(room, { userID: profile.data?.id ?? '' });
    return <GameRoomCard key={room.roomID} roomID={room.roomID} ownerName={owner.name} ownerAvatar={<PlayerAvatar name={owner.name} avatar={owner.avatar} size={32} />} playerCount={room.roomPlayer.length} maxPlayers={room.maxPlayers} status={room.status === 'match' ? '等待入席' : '正在远征'} privateRoom={room.visibility === 'private'} actionLabel={entry.label} actionDisabled={!entry.allowed} onEnter={() => enter(room)} />;
  };
  const loading = !lobby.hasLoaded && !lobby.error || profile.loading && !profile.data;
  return <AppShell title="海岛大厅" profile={profile.data}>{loading ? <CatanLoading /> : <GameLobbyPage eyebrow="CATAN EXPEDITION" title={<>从一座村庄，<br />到你的海岛。</>} description="用资源铺路，用交换建设。每一个决定，都让岛屿长出新的可能。" media={<img src={hero} alt="原创深海木质海岛" />} caption="BUILD. TRADE. BELONG." facts={facts} browserEyebrow="YOUR NEXT TABLE" browserTitle="找到房间，一起登岛。" roomCount={`${lobby.rooms.length} 个可见房间`} filters={filters} filter={lobby.filter} onFilterChange={lobby.setFilter} query={lobby.query} onQueryChange={lobby.setQuery} rooms={lobby.filteredRooms} renderRoom={renderRoom} onCreate={() => page.open('create')} onShare={() => page.open('share')} joinCode={page.code} onJoinCodeChange={page.setCode} onJoin={() => { page.open('join'); void page.find(); }} error={state} footer={<small>GAMEBUS · CATAN EXPEDITION</small>} desktopAside={<><section className="ct-lobby-guide"><header><div><small>BEFORE YOU SET SAIL</small><h2>交换资源，建设海岛。</h2></div><img src={bird} alt="原创海岛向导" /></header><p>铺设道路，建立村庄，升级城市。先在自己的回合达到 10 分，赢得这次远征。</p><Link to="/game/catan/guide">先看玩法<ArrowRight size={16} /></Link></section></>} />}
    {page.panel === 'create' && <GameMobileCreateRoomDialog themeClassName="catan-root" title="创建海岛房间" description="经典基础版，3–4 人准备后即可登岛。" visibility={visibility} onVisibilityChange={setVisibility} hint="每阶段 120 秒；强制弃牌 60 秒。超时由 AI 完成合法操作。" pending={page.action.pending} error={page.action.error && <Feedback error>{page.action.error}</Feedback>} onClose={page.close} onSubmit={() => void page.create()} />}
    {page.panel === 'share' && <GameMobileShareDialog themeClassName="catan-root" gameName="Catan · 卡坦岛" url={`${window.location.origin}/game/catan`} color="#102e5b" background="#fff3dc" onClose={page.close} />}
    {page.panel === 'join' && <GameRoomLookupDialog themeClassName="catan-root" code={page.code} onCodeChange={page.setCode} room={page.foundRoom} userID={profile.data?.id ?? ''} pending={page.action.pending} error={page.action.error} onFind={() => void page.find()} onEnter={() => { page.enterFound(); }} onClose={page.closeLookup} renderAvatar={(name, avatar) => <PlayerAvatar name={name} avatar={avatar} size={36} />} />}
  </AppShell>;
}
