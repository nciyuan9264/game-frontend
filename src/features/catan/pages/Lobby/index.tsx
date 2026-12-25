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
import { createCatanRoom, lookupCatanRoom } from '../../api/room';
import { AppShell, PlayerAvatar } from '../../components/AppShell';
import { bird, hero } from '../../components/Artwork';
import { CatanLoading } from '../../components/LoadingState';
import { useCatanLobby } from '../../hooks/useCatanLobby';
import type { CatanRoom, Visibility } from '../../model/types';

const filters = [{ value: 'all', label: '全部房间' }, { value: 'joinable', label: '可加入' }, { value: 'playing', label: '对局中' }] as const;
const facts = [{ icon: <Users />, value: '3–4', label: '位船员' }, { icon: <Layers3 />, value: '10', label: '分获胜' }, { icon: <BookOpen />, value: '经典', label: '基础版' }];
export default function Lobby() {
  const { isMobile } = useMobileViewport(); const navigate = useNavigate(); const profile = useAsyncResource(getProfile); const lobby = useCatanLobby();
  const [visibility, setVisibility] = useState<Visibility>('public');
  const enter = (room: CatanRoom) => navigate(`/game/catan/match?roomID=${encodeURIComponent(room.roomID)}`);
  const page = useGameLobbyPage({ initialDraft: 'public' as Visibility, initialPanel: new URLSearchParams(window.location.search).get('create') === '1' ? 'create' : undefined, createRoom: (_draft, signal) => createCatanRoom(visibility, signal), enterCreated: created => navigate(`/game/catan/match?roomID=${encodeURIComponent(created.roomID)}`), lookupRoom: lookupCatanRoom, enterRoom: enter, canEnter: room => roomEntry(room, { userID: profile.data?.id ?? '' }).allowed });
  const state = lobby.error ? <Feedback error>海岛暂时无法连接。<ActionButton onClick={lobby.refresh}>重新连接</ActionButton></Feedback> : undefined;
  const renderRoom = (room: CatanRoom) => {
    const owner = roomOwnerProfile(room); const entry = roomEntry(room, { userID: profile.data?.id ?? '' });
    return isMobile ? <GameMobileRoomCard key={room.roomID} roomID={room.roomID} ownerName={owner.name} ownerAvatar={<PlayerAvatar name={owner.name} avatar={owner.avatar} size={32} />} playerCount={room.roomPlayer.length} maxPlayers={room.maxPlayers} status={room.status === 'match' ? '等待入席' : '正在远征'} privateRoom={room.visibility === 'private'} actionLabel={entry.label} actionDisabled={!entry.allowed} onEnter={() => enter(room)} />
      : <article className="ct-room-card" key={room.roomID}><header><b>#{room.roomID}</b><span>{room.status === 'match' ? '等待入席' : '正在远征'}</span></header><div><PlayerAvatar name={owner.name} avatar={owner.avatar} /><h3>{owner.name}的海岛</h3></div><footer><span>{room.visibility === 'private' ? '私密' : '公开'} · {room.roomPlayer.length} / {room.maxPlayers} 位船员</span><ActionButton disabled={!entry.allowed} onClick={() => enter(room)}>{entry.label}<ArrowRight size={16} /></ActionButton></footer></article>;
  };
  const loading = !lobby.hasLoaded && !lobby.error || profile.loading && !profile.data;
  return <AppShell title="海岛大厅" profile={profile.data}>{loading ? <CatanLoading /> : isMobile ? <GameMobileLobby eyebrow="CATAN EXPEDITION" title={<>从一座村庄，<br />到你的海岛。</>} description="用资源铺路，用交换建设。每一个决定，都让岛屿长出新的可能。" media={<img src={hero} alt="原创深海木质海岛" />} caption="BUILD. TRADE. BELONG." facts={facts} browserEyebrow="YOUR NEXT TABLE" browserTitle="找到房间，一起登岛。" roomCount={`${lobby.rooms.length} 个可见房间`} filters={filters} filter={lobby.filter} onFilterChange={lobby.setFilter} query={lobby.query} onQueryChange={lobby.setQuery} rooms={lobby.filteredRooms} renderRoom={renderRoom} onCreate={() => page.open('create')} onShare={() => page.open('share')} joinCode={page.code} onJoinCodeChange={page.setCode} onJoin={() => { page.open('join'); void page.find(); }} error={state} footer={<small>GAMEBUS · CATAN EXPEDITION</small>} />
    : <div className="ct-lobby">
      <section className="ct-lobby-hero"><img src={hero} alt="原创深海木质海岛" /><div><small>CATAN EXPEDITION</small><h1>从一座村庄，<br />到你的海岛。</h1><p>掷骰收获资源，铺路建立村庄，和朋友一起开拓卡坦岛。</p><nav><ActionButton variant="primary" onClick={() => page.open('create')}><Plus size={18} />创建房间</ActionButton><ActionButton onClick={() => page.open('share')}><Share2 size={17} />分享游戏</ActionButton></nav></div></section>
      <div className="ct-facts">{facts.map(fact => <span key={fact.label}>{fact.icon}<b>{fact.value}</b><small>{fact.label}</small></span>)}</div>
      <div className="ct-lobby-body"><section className="ct-browser">
        <header><div><small>YOUR NEXT TABLE</small><h2>找到房间，一起登岛。</h2></div><span>{lobby.rooms.length} 个可见房间</span></header>
        <nav><GameLobbyTabs items={filters} value={lobby.filter} onChange={lobby.setFilter} /><GameLobbySearch value={lobby.query} onChange={lobby.setQuery} /></nav>
        {state ?? (lobby.filteredRooms.length ? <div className="ct-room-list">{lobby.filteredRooms.map(renderRoom)}</div> : lobby.query.trim() || lobby.filter !== 'all' ? <GameLobbyNoResults className="ct-empty" onReset={() => { lobby.setQuery(''); lobby.setFilter('all'); }} /> : <div className="ct-empty"><Layers3 size={32} /><h3>海岛正在等第一位船员。</h3><p>创建房间，邀请朋友或添加 AI。</p></div>)}
      </section><aside className="ct-lobby-aside">
        <GameLobbyJoin className="ct-join" title="朋友已经开好海岛？" code={page.code} onCodeChange={page.setCode} onFind={() => { page.open('join'); void page.find(); }} />
        <section className="ct-lobby-guide"><header><div><small>BEFORE YOU SET SAIL</small><h2>交换资源，建设海岛。</h2></div><img src={bird} alt="原创海岛向导" /></header><p>铺设道路，建立村庄，升级城市。先在自己的回合达到 10 分，赢得这次远征。</p><Link to="/game/catan/guide">先看玩法<ArrowRight size={16} /></Link></section>
      </aside></div><footer className="ct-footer"><span>GAMEBUS · CATAN EXPEDITION</span><span>从一座村庄，到你的海岛。</span></footer>
    </div>}
    {page.panel === 'create' && <GameMobileCreateRoomDialog themeClassName="catan-root" title="创建海岛房间" description="经典基础版，3–4 人准备后即可登岛。" visibility={visibility} onVisibilityChange={setVisibility} hint="每阶段 120 秒；强制弃牌 60 秒。超时由 AI 完成合法操作。" disabled={!profile.data} pending={page.action.pending} error={page.action.error && <Feedback error>{page.action.error}</Feedback>} onClose={page.close} onSubmit={() => void page.create()} />}
    {page.panel === 'share' && <GameMobileShareDialog themeClassName="catan-root" gameName="Catan · 卡坦岛" url={`${window.location.origin}/game/catan`} color="#102e5b" background="#fff3dc" onClose={page.close} />}
    {page.panel === 'join' && <GameRoomLookupDialog themeClassName="catan-root" code={page.code} onCodeChange={page.setCode} room={page.foundRoom} userID={profile.data?.id ?? ''} pending={page.action.pending} error={page.action.error} onFind={() => void page.find()} onEnter={() => { page.enterFound(); }} onClose={page.closeLookup} renderAvatar={(name, avatar) => <PlayerAvatar name={name} avatar={avatar} size={36} />} />}
  </AppShell>;
}
