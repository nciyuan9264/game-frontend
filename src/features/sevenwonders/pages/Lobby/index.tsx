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
import { createSevenWondersRoom, lookupSevenWondersRoom } from '../../api/room';
import { AppShell, PlayerAvatar } from '../../components/AppShell';
import { bird, hero } from '../../components/Artwork';
import { SevenWondersLoading } from '../../components/LoadingState';
import { useSevenWondersLobby } from '../../hooks/useSevenWondersLobby';
import type { SevenWondersRoom, Visibility } from '../../model/types';

const filters = [{ value: 'all', label: '全部' }, { value: 'joinable', label: '可加入' }, { value: 'playing', label: '对局中' }] as const;
const facts = [{ icon: <Users />, value: '2', label: '位领袖' }, { icon: <Layers3 />, value: '3', label: '个时代' }, { icon: <BookOpen />, value: '经典', label: '基础规则' }];
export default function Lobby() {
   const navigate = useNavigate(); const profile = useAsyncResource(getProfile); const lobby = useSevenWondersLobby();
  const [visibility, setVisibility] = useState<Visibility>('public');
  const enter = (room: SevenWondersRoom) => navigate(`/game/sevenwonders/match?roomID=${encodeURIComponent(room.roomID)}`);
  const page = useGameLobbyPage({ initialPanel: new URLSearchParams(window.location.search).get('create') === '1' ? 'create' : undefined, initialDraft: 'public' as Visibility, createRoom: (_draft, signal) => createSevenWondersRoom(visibility, signal), enterCreated: created => navigate(`/game/sevenwonders/match?roomID=${encodeURIComponent(created.roomID)}`), lookupRoom: lookupSevenWondersRoom, enterRoom: enter, canEnter: room => roomEntry(room, { userID: profile.data?.id ?? '' }).allowed });
  const state = lobby.error ? <Feedback error>牌桌暂时无法连接。<ActionButton onClick={lobby.refresh}>重新连接</ActionButton></Feedback> : undefined;
  const renderRoom = (room: SevenWondersRoom) => {
    const owner = roomOwnerProfile(room); const entry = roomEntry(room, { userID: profile.data?.id ?? '' });
    return <GameRoomCard key={room.roomID} roomID={room.roomID} ownerName={owner.name} ownerAvatar={<PlayerAvatar name={owner.name} avatar={owner.avatar} size={32} />} playerCount={room.roomPlayer.length} maxPlayers={room.maxPlayers} progress={{ current: room.progressCurrent ?? 0, total: room.progressTotal ?? 0, label: "时代牌进度" }} status={room.status === 'match' ? '等待入席' : '正在对决'} privateRoom={room.visibility === 'private'} actionLabel={entry.label} actionDisabled={!entry.allowed} onEnter={() => enter(room)} />;
  };
  const loading = !lobby.hasLoaded && !lobby.error || profile.loading && !profile.data;
  return <AppShell title="文明大厅" profile={profile.data}>{loading ? <SevenWondersLoading /> : <GameLobbyPage eyebrow="7 WONDERS DUEL" title={<>两座文明，<br />一个时代。</>} description="军事、科技与文明，三条通往胜利的道路。选择一张牌，决定文明的未来。" media={<img src={hero} alt="原型原创地中海文明海岸" />} caption="TWO CITIES. ONE CIVILIZATION." facts={facts} browserEyebrow="YOUR NEXT TABLE" browserTitle="挑一张牌桌，开始对决。" roomCount={`${lobby.rooms.length} 个可见房间`} filters={filters} filter={lobby.filter} onFilterChange={lobby.setFilter} query={lobby.query} onQueryChange={lobby.setQuery} rooms={lobby.filteredRooms} renderRoom={renderRoom} onCreate={() => page.open('create')} onShare={() => page.open('share')} joinCode={page.code} onJoinCodeChange={page.setCode} onJoin={() => { page.open('join'); void page.find(); }} error={state} footer={<small>GAMEBUS · 7 WONDERS DUEL</small>} desktopAside={<><section className="sw-lobby-guide"><header><div><small>BEFORE YOUR FIRST AGE</small><h2>选择一张，改变时代。</h2></div><img src={bird} alt="原型原创文明建筑" /></header><p>取走未被遮盖的牌，建造建筑、换取金币或修建奇迹。每一个选择，都为文明留下方向。</p><Link to="/game/sevenwonders/guide">先看玩法<ArrowRight size={16} /></Link></section></>} />}
    {page.panel === 'create' && <GameMobileCreateRoomDialog themeClassName="sevenwonders-root" title="创建文明牌桌" description="经典基础版，两位玩家准备后开始奇迹选秀。" visibility={visibility} onVisibilityChange={setVisibility} hint="每次决定 60 秒，超时由 AI 完成当前合法操作。" pending={page.action.pending} error={page.action.error && <Feedback error>{page.action.error}</Feedback>} onClose={page.close} onSubmit={() => void page.create()} />}
    {page.panel === 'share' && <GameMobileShareDialog themeClassName="sevenwonders-root" gameName="SevenWonders · 七大奇迹：对决" url={`${window.location.origin}/game/sevenwonders`} color="#102e5b" background="#fff3dc" onClose={page.close} />}
    {page.panel === 'join' && <GameRoomLookupDialog themeClassName="sevenwonders-root" code={page.code} onCodeChange={page.setCode} room={page.foundRoom} userID={profile.data?.id ?? ''} pending={page.action.pending} error={page.action.error} onFind={() => void page.find()} onEnter={() => { page.enterFound(); }} onClose={page.closeLookup} renderAvatar={(name, avatar) => <PlayerAvatar name={name} avatar={avatar} size={36} />} />}
  </AppShell>;
}
