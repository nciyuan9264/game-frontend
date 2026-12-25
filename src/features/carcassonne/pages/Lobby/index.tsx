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
import { createCarcassonneRoom, lookupCarcassonneRoom } from '../../api/room';
import { AppShell, PlayerAvatar } from '../../components/AppShell';
import { explorer, hero } from '../../components/Artwork';
import { CarcassonneLoading } from '../../components/LoadingState';
import { useCarcassonneLobby } from '../../hooks/useCarcassonneLobby';
import type { CarcassonneRoom, Visibility } from '../../model/types';

const filters = [{ value: 'all', label: '全部房间' }, { value: 'joinable', label: '可加入' }, { value: 'playing', label: '对局中' }] as const;
const facts = [{ icon: <Users />, value: '2–5', label: '位建筑师' }, { icon: <Layers3 />, value: '72', label: '块地块' }, { icon: <BookOpen />, value: '经典', label: '城市与农田' }];
export default function Lobby() {
  const { isMobile } = useMobileViewport(); const navigate = useNavigate(); const profile = useAsyncResource(getProfile); const lobby = useCarcassonneLobby();
  const [visibility, setVisibility] = useState<Visibility>('public');
  const enter = (room: CarcassonneRoom) => navigate(`/game/carcassonne/match?roomID=${encodeURIComponent(room.roomID)}`);
  const page = useGameLobbyPage({ initialDraft: 'public' as Visibility, initialPanel: new URLSearchParams(window.location.search).get('create') === '1' ? 'create' : undefined, createRoom: (_draft, signal) => createCarcassonneRoom(visibility, signal), enterCreated: created => navigate(`/game/carcassonne/match?roomID=${encodeURIComponent(created.roomID)}`), lookupRoom: lookupCarcassonneRoom, enterRoom: enter, canEnter: room => roomEntry(room, { userID: profile.data?.id ?? '' }).allowed });
  const state = lobby.error ? <Feedback error>牌桌暂时无法连接。<ActionButton onClick={lobby.refresh}>重新连接</ActionButton></Feedback> : undefined;
  const renderRoom = (room: CarcassonneRoom) => {
    const owner = roomOwnerProfile(room); const entry = roomEntry(room, { userID: profile.data?.id ?? '' });
    return isMobile ? <GameMobileRoomCard key={room.roomID} roomID={room.roomID} ownerName={owner.name} ownerAvatar={<PlayerAvatar name={owner.name} avatar={owner.avatar} size={32} />} playerCount={room.roomPlayer.length} maxPlayers={room.maxPlayers} status={room.status === 'match' ? '等待入席' : '正在拼城'} privateRoom={room.visibility === 'private'} actionLabel={entry.label} actionDisabled={!entry.allowed} onEnter={() => enter(room)} progress={room.progressTotal && room.progressTotal > 0 ? { current: room.progressCurrent ?? 0, total: room.progressTotal, label: `${room.progressCurrent ?? 0} / ${room.progressTotal} 块地` } : undefined} />
      : <article className="cc-room-card" key={room.roomID}><header><b>#{room.roomID}</b><span>{room.status === 'match' ? '等待入席' : '正在拼城'}</span></header><div><PlayerAvatar name={owner.name} avatar={owner.avatar} /><h3>{owner.name}的牌桌</h3></div><footer><span>{room.visibility === 'private' ? '私密' : '公开'} · {room.roomPlayer.length} / {room.maxPlayers} 位建筑师</span><ActionButton disabled={!entry.allowed} onClick={() => enter(room)}>{entry.label}<ArrowRight size={16} /></ActionButton></footer></article>;
  };
  const loading = !lobby.hasLoaded && !lobby.error || profile.loading && !profile.data;
  return <AppShell title="拼城大厅" profile={profile.data}>{loading ? <CarcassonneLoading /> : isMobile ? <GameMobileLobby eyebrow="CARCASSONNE LANDSCAPE" title={<>一块地，<br />一个新世界。</>} description="拼接城墙、道路和农田，用七枚随从守住你的选择。和朋友一起连成一片风景。" media={<img src={hero} alt="原创法式微缩城镇" />} caption="ONE TILE. A NEW WORLD." facts={facts} browserEyebrow="YOUR NEXT TABLE" browserTitle="挑一张牌桌，开始拼城。" roomCount={`${lobby.rooms.length} 个可见房间`} filters={filters} filter={lobby.filter} onFilterChange={lobby.setFilter} query={lobby.query} onQueryChange={lobby.setQuery} rooms={lobby.filteredRooms} renderRoom={renderRoom} onCreate={() => page.open('create')} onShare={() => page.open('share')} joinCode={page.code} onJoinCodeChange={page.setCode} onJoin={() => { page.open('join'); void page.find(); }} error={state} footer={<small>GAMEBUS · CARCASSONNE LANDSCAPE</small>} />
    : <div className="cc-lobby">
      <section className="cc-lobby-hero"><img src={hero} alt="原创法式微缩城镇" /><div><small>CARCASSONNE LANDSCAPE</small><h1>一块地，<br />一个新世界。</h1><p>拼入地块，派出随从。与朋友一起，把每一块连成风景。</p><nav><ActionButton variant="primary" onClick={() => page.open('create')}><Plus size={18} />创建房间</ActionButton><ActionButton onClick={() => page.open('share')}><Share2 size={17} />分享游戏</ActionButton></nav></div></section>
      <div className="cc-facts">{facts.map(fact => <span key={fact.label}>{fact.icon}<b>{fact.value}</b><small>{fact.label}</small></span>)}</div>
      <div className="cc-lobby-body"><section className="cc-browser">
        <header><div><small>YOUR NEXT TABLE</small><h2>挑一张牌桌，开始拼城。</h2></div><span>{lobby.rooms.length} 个可见房间</span></header>
        <nav><GameLobbyTabs items={filters} value={lobby.filter} onChange={lobby.setFilter} /><GameLobbySearch value={lobby.query} onChange={lobby.setQuery} /></nav>
        {state ?? (lobby.filteredRooms.length ? <div className="cc-room-list">{lobby.filteredRooms.map(renderRoom)}</div> : lobby.query.trim() || lobby.filter !== 'all' ? <GameLobbyNoResults className="cc-empty" onReset={() => { lobby.setQuery(''); lobby.setFilter('all'); }} /> : <div className="cc-empty"><Layers3 size={32} /><h3>牌桌正在等第一位建筑师。</h3><p>创建房间，邀请朋友或添加 AI。</p></div>)}
      </section><aside className="cc-lobby-aside">
        <GameLobbyJoin className="cc-join" title="朋友已经开好牌桌？" code={page.code} onCodeChange={page.setCode} onFind={() => { page.open('join'); void page.find(); }} />
        <section className="cc-lobby-guide"><header><div><small>BEFORE YOUR FIRST TILE</small><h2>拼地块，再派随从。</h2></div><img src={explorer} alt="原创随从探索者" /></header><p>城市接城市，道路接道路。随从只驻守无人占领的连通区域；完成后计分并收回。</p><Link to="/game/carcassonne/guide">先看玩法<ArrowRight size={16} /></Link></section>
      </aside></div><footer className="cc-footer"><span>GAMEBUS · CARCASSONNE LANDSCAPE</span><span>一块地，一个新世界。</span></footer>
    </div>}
    {page.panel === 'create' && <GameMobileCreateRoomDialog themeClassName="carcassonne-root" title="创建拼城牌桌" description="经典基础版 · 含农夫，含农夫，2–5 人准备后即可开局。" visibility={visibility} onVisibilityChange={setVisibility} hint="每手 60 秒，超时自动完成合法操作。" disabled={!profile.data} pending={page.action.pending} error={page.action.error && <Feedback error>{page.action.error}</Feedback>} onClose={page.close} onSubmit={() => void page.create()} />}
    {page.panel === 'share' && <GameMobileShareDialog themeClassName="carcassonne-root" gameName="Carcassonne · 卡卡颂" url={`${window.location.origin}/game/carcassonne`} color="#365442" background="#f7f5ee" onClose={page.close} />}
    {page.panel === 'join' && <GameRoomLookupDialog themeClassName="carcassonne-root" code={page.code} onCodeChange={page.setCode} room={page.foundRoom} userID={profile.data?.id ?? ''} pending={page.action.pending} error={page.action.error} onFind={() => void page.find()} onEnter={() => { page.enterFound(); }} onClose={page.closeLookup} renderAvatar={(name, avatar) => <PlayerAvatar name={name} avatar={avatar} size={36} />} />}
  </AppShell>;
}
