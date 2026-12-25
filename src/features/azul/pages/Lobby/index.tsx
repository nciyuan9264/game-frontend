import { GameLobbyJoin, GameLobbyNoResults, GameLobbySearch, GameLobbyTabs, GameRoomLookupDialog } from '@/components/GameUI/GameLobbyControls';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { ArrowRight, BookOpen, Layers3, Plus, Share2, Users } from 'lucide-react';
import { GameMobileCreateRoomDialog, GameMobileLobby, GameMobileRoomCard, GameMobileShareDialog } from '@/components/GameUI/GamePublicMobile';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { Feedback } from '@/components/GameUI/Panel';
import { getProfile } from '@/features/game-core/api/auth';
import { useGameLobbyPage } from '@/features/game-core/hooks/useGameLobbyPage';
import { useMobileViewport } from '@/features/game-core/hooks/useMobileViewport';
import { roomEntry, roomOwnerProfile } from '@/features/game-core/model/room';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { createAzulRoom, lookupAzulRoom } from '../../api/room';
import { AppShell, PlayerAvatar } from '../../components/AppShell';
import { bird, hero } from '../../components/Artwork';
import { AzulLoading } from '../../components/LoadingState';
import { useAzulLobby } from '../../hooks/useAzulLobby';
import type { AzulRoom, Visibility } from '../../model/types';

const filters = [{ value: 'all', label: '全部房间' }, { value: 'joinable', label: '可加入' }, { value: 'playing', label: '对局中' }] as const;
const facts = [{ icon: <Users />, value: '2–4', label: '位工匠' }, { icon: <Layers3 />, value: '5 / 7 / 9', label: '间工坊' }, { icon: <BookOpen />, value: '经典', label: '彩色墙面' }];
export default function Lobby() {
  const { isMobile } = useMobileViewport(); const navigate = useNavigate(); const profile = useAsyncResource(getProfile); const lobby = useAzulLobby();
  const [visibility, setVisibility] = useState<Visibility>('public');
  const enter = (room: AzulRoom) => navigate(`/game/azul/match?roomID=${encodeURIComponent(room.roomID)}`);
  const page = useGameLobbyPage({ initialDraft: 'public' as Visibility, initialPanel: new URLSearchParams(window.location.search).get('create') === '1' ? 'create' : undefined, createRoom: (_draft, signal) => createAzulRoom(visibility, signal), enterCreated: created => navigate(`/game/azul/match?roomID=${encodeURIComponent(created.roomID)}`), lookupRoom: lookupAzulRoom, enterRoom: enter, canEnter: room => roomEntry(room, { userID: profile.data?.id ?? '' }).allowed });
  const state = lobby.error ? <Feedback error>工坊暂时无法连接。<ActionButton onClick={lobby.refresh}>重新连接</ActionButton></Feedback> : undefined;
  const renderRoom = (room: AzulRoom) => {
    const owner = roomOwnerProfile(room); const entry = roomEntry(room, { userID: profile.data?.id ?? '' });
    return isMobile ? <GameMobileRoomCard key={room.roomID} roomID={room.roomID} ownerName={owner.name} ownerAvatar={<PlayerAvatar name={owner.name} avatar={owner.avatar} size={32} />} playerCount={room.roomPlayer.length} maxPlayers={room.maxPlayers} status={room.status === 'match' ? '等待入席' : '正在创作'} privateRoom={room.visibility === 'private'} actionLabel={entry.label} actionDisabled={!entry.allowed} onEnter={() => enter(room)} />
      : <article className="az-room-card" key={room.roomID}><header><b>#{room.roomID}</b><span>{room.status === 'match' ? '等待入席' : '正在创作'}</span></header><div><PlayerAvatar name={owner.name} avatar={owner.avatar} /><h3>{owner.name}的工坊</h3></div><footer><span>{room.visibility === 'private' ? '私密' : '公开'} · {room.roomPlayer.length} / {room.maxPlayers} 位工匠</span><ActionButton disabled={!entry.allowed} onClick={() => enter(room)}>{entry.label}<ArrowRight size={16} /></ActionButton></footer></article>;
  };
  const loading = !lobby.hasLoaded && !lobby.error || profile.loading && !profile.data;
  return <AppShell title="花砖大厅" profile={profile.data}>{loading ? <AzulLoading /> : isMobile ? <GameMobileLobby eyebrow="AZULEJO ATELIER" title={<>一片花砖，<br />一手巧思。</>} description="把五色花砖铺成自己的作品。在葡萄牙工坊里，和朋友慢慢下一手。" media={<img src={hero} alt="原创陶瓷拱门与花砖工坊" />} caption="A LITTLE COLOUR. A CLEVER MOVE." facts={facts} browserEyebrow="YOUR NEXT TABLE" browserTitle="挑一间工坊，开始创作。" roomCount={`${lobby.rooms.length} 个可见房间`} filters={filters} filter={lobby.filter} onFilterChange={lobby.setFilter} query={lobby.query} onQueryChange={lobby.setQuery} rooms={lobby.filteredRooms} renderRoom={renderRoom} onCreate={() => page.open('create')} onShare={() => page.open('share')} joinCode={page.code} onJoinCodeChange={page.setCode} onJoin={() => { page.open('join'); void page.find(); }} error={state} footer={<small>GAMEBUS · AZULEJO ATELIER</small>} />
    : <div className="az-lobby">
      <section className="az-lobby-hero"><img src={hero} alt="原创陶瓷拱门与花砖工坊" /><div><small>AZULEJO ATELIER</small><h1>一片花砖，<br />一手巧思。</h1><p>五色花砖，刚刚好的一手。和朋友把灵感铺成作品。</p><nav><ActionButton variant="primary" onClick={() => page.open('create')}><Plus size={18} />创建房间</ActionButton><ActionButton onClick={() => page.open('share')}><Share2 size={17} />分享游戏</ActionButton></nav></div></section>
      <div className="az-facts">{facts.map(fact => <span key={fact.label}>{fact.icon}<b>{fact.value}</b><small>{fact.label}</small></span>)}</div>
      <div className="az-lobby-body"><section className="az-browser">
        <header><div><small>YOUR NEXT TABLE</small><h2>挑一间工坊，开始创作。</h2></div><span>{lobby.rooms.length} 个可见房间</span></header>
        <nav><GameLobbyTabs items={filters} value={lobby.filter} onChange={lobby.setFilter} /><GameLobbySearch value={lobby.query} onChange={lobby.setQuery} /></nav>
        {state ?? (lobby.filteredRooms.length ? <div className="az-room-list">{lobby.filteredRooms.map(renderRoom)}</div> : lobby.query.trim() || lobby.filter !== 'all' ? <GameLobbyNoResults className="az-empty" onReset={() => { lobby.setQuery(''); lobby.setFilter('all'); }} /> : <div className="az-empty"><Layers3 size={32} /><h3>工坊正在等第一位工匠。</h3><p>创建房间，邀请朋友或添加 AI。</p></div>)}
      </section><aside className="az-lobby-aside">
        <GameLobbyJoin className="az-join" title="朋友已经开好工坊？" code={page.code} onCodeChange={page.setCode} onFind={() => { page.open('join'); void page.find(); }} />
        <section className="az-lobby-guide"><header><div><small>BEFORE YOUR FIRST TILE</small><h2>拿整组，放一行。</h2></div><img src={bird} alt="原创瓷燕向导" /></header><p>填满花纹行，按顺序把花砖铺上墙。刚刚好的一手，才是真正的巧思。</p><Link to="/game/azul/guide">先看玩法<ArrowRight size={16} /></Link></section>
      </aside></div><footer className="az-footer"><span>GAMEBUS · AZULEJO ATELIER</span><span>一片花砖，一手巧思。</span></footer>
    </div>}
    {page.panel === 'create' && <GameMobileCreateRoomDialog themeClassName="azul-root" title="创建花砖工坊" description="经典彩色墙面，2–4 人准备后即可开局。" visibility={visibility} onVisibilityChange={setVisibility} hint="每手 60 秒，超时自动完成合法操作。" disabled={!profile.data} pending={page.action.pending} error={page.action.error && <Feedback error>{page.action.error}</Feedback>} onClose={page.close} onSubmit={() => void page.create()} />}
    {page.panel === 'share' && <GameMobileShareDialog themeClassName="azul-root" gameName="Azul · 花砖物语" url={`${window.location.origin}/game/azul`} color="#102e5b" background="#fff3dc" onClose={page.close} />}
    {page.panel === 'join' && <GameRoomLookupDialog themeClassName="azul-root" code={page.code} onCodeChange={page.setCode} room={page.foundRoom} userID={profile.data?.id ?? ''} pending={page.action.pending} error={page.action.error} onFind={() => void page.find()} onEnter={() => { page.enterFound(); }} onClose={page.closeLookup} renderAvatar={(name, avatar) => <PlayerAvatar name={name} avatar={avatar} size={36} />} />}
  </AppShell>;
}
