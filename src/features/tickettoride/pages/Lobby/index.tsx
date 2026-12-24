import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { ArrowRight, BookOpen, Layers3, Plus, Search, Share2, Users } from 'lucide-react';
import { GameMobileCreateRoomDialog, GameMobileLobby, GameMobileRoomCard, GameMobileShareDialog } from '@/components/GameUI/GamePublicMobile';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { Feedback } from '@/components/GameUI/Panel';
import { getProfile } from '@/features/game-core/api/auth';
import { useGameLobbyPage } from '@/features/game-core/hooks/useGameLobbyPage';
import { useMobileViewport } from '@/features/game-core/hooks/useMobileViewport';
import { roomEntry, roomOwnerProfile } from '@/features/game-core/model/room';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { createTicketToRideRoom, lookupTicketToRideRoom } from '../../api/room';
import { AppShell, PlayerAvatar } from '../../components/AppShell';
import { kit, hero } from '../../components/Artwork';
import { Dialog } from '../../components/Dialog';
import { TicketToRideLoading } from '../../components/LoadingState';
import { useTicketToRideLobby } from '../../hooks/useTicketToRideLobby';
import type { TicketToRideRoom, Visibility } from '../../model/types';

const filters = [{ value: 'all', label: '全部' }, { value: 'joinable', label: '可加入' }, { value: 'playing', label: '对局中' }] as const;
const facts = [{ icon: <Users />, value: '2–5', label: '位旅人' }, { icon: <Layers3 />, value: '45', label: '节车厢' }, { icon: <BookOpen />, value: '经典', label: '基础版' }];
export default function Lobby() {
  const { isMobile } = useMobileViewport(); const navigate = useNavigate(); const profile = useAsyncResource(getProfile); const lobby = useTicketToRideLobby();
  const [visibility, setVisibility] = useState<Visibility>('public');
  const enter = (room: TicketToRideRoom) => navigate(`/game/tickettoride/match?roomID=${encodeURIComponent(room.roomID)}`);
  const page = useGameLobbyPage({ initialDraft: 'public' as Visibility, createRoom: (_draft, signal) => createTicketToRideRoom(visibility, signal), enterCreated: created => navigate(`/game/tickettoride/match?roomID=${encodeURIComponent(created.roomID)}`), lookupRoom: lookupTicketToRideRoom, enterRoom: enter, canEnter: room => roomEntry(room, { userID: profile.data?.id ?? '' }).allowed });
  const state = lobby.error ? <Feedback error>铁路暂时无法连接。<ActionButton onClick={lobby.refresh}>重新连接</ActionButton></Feedback> : undefined;
  const renderRoom = (room: TicketToRideRoom) => {
    const owner = roomOwnerProfile(room); const entry = roomEntry(room, { userID: profile.data?.id ?? '' });
    return isMobile ? <GameMobileRoomCard key={room.roomID} roomID={room.roomID} ownerName={owner.name} ownerAvatar={<PlayerAvatar name={owner.name} avatar={owner.avatar} size={32} />} playerCount={room.roomPlayer.length} maxPlayers={room.maxPlayers} status={room.status === 'match' ? '等待入席' : '正在旅程'} privateRoom={room.visibility === 'private'} actionLabel={entry.label} actionDisabled={!entry.allowed} onEnter={() => enter(room)} />
      : <article className="tr-room-card" key={room.roomID}><header><b>#{room.roomID}</b><span>{room.status === 'match' ? '等待入席' : '正在旅程'}</span></header><div><PlayerAvatar name={owner.name} avatar={owner.avatar} /><h3>{owner.name}的铁路</h3></div><footer><span>{room.visibility === 'private' ? '私密' : '公开'} · {room.roomPlayer.length} / {room.maxPlayers} 位旅人</span><ActionButton disabled={!entry.allowed} onClick={() => enter(room)}>{entry.label}<ArrowRight size={16} /></ActionButton></footer></article>;
  };
  const loading = !lobby.hasLoaded && !lobby.error || profile.loading && !profile.data;
  return <AppShell title="铁路大厅" profile={profile.data}>{loading ? <TicketToRideLoading /> : isMobile ? <GameMobileLobby eyebrow="TICKET TO RIDE · CLASSIC USA" title={<>从一张车票，<br />去你想去的远方。</>} description="收集火车牌，连接北美城市。每一段铁路，都让目的地更近一些。" media={<img src={hero} alt="原创蒸汽铁路" />} caption="ONE TICKET. A WORLD OF JOURNEYS." facts={facts} browserEyebrow="YOUR NEXT TABLE" browserTitle="找到房间，一起出发。" roomCount={`${lobby.rooms.length} 个可见房间`} filters={filters} filter={lobby.filter} onFilterChange={lobby.setFilter} query={lobby.query} onQueryChange={lobby.setQuery} rooms={lobby.filteredRooms} renderRoom={renderRoom} onCreate={() => page.open('create')} onShare={() => page.open('share')} joinCode={page.code} onJoinCodeChange={page.setCode} onJoin={() => { page.open('join'); void page.find(); }} error={state} footer={<small>GAMEBUS · TICKET TO RIDE · CLASSIC USA</small>} />
    : <div className="tr-lobby">
      <section className="tr-lobby-hero"><img src={hero} alt="原创蒸汽铁路" /><div><small>TICKET TO RIDE · CLASSIC USA</small><h1>从一张车票，<br />去你想去的远方。</h1><p>收集同色火车牌，连接城市，和朋友一起开启北美铁路之旅。</p><nav><ActionButton variant="primary" onClick={() => page.open('create')}><Plus size={18} />创建房间</ActionButton><ActionButton onClick={() => page.open('share')}><Share2 size={17} />分享游戏</ActionButton></nav></div></section>
      <div className="tr-facts">{facts.map(fact => <span key={fact.label}>{fact.icon}<b>{fact.value}</b><small>{fact.label}</small></span>)}</div>
      <div className="tr-lobby-body"><section className="tr-browser">
        <header><div><small>YOUR NEXT TABLE</small><h2>找到房间，一起出发。</h2></div><span>{lobby.rooms.length} 个可见房间</span></header>
        <nav>{filters.map(filter => <button type="button" key={filter.value} aria-pressed={lobby.filter === filter.value} onClick={() => lobby.setFilter(filter.value)}>{filter.label}</button>)}<label><Search size={16} /><input aria-label="搜索房间号或房主" value={lobby.query} onChange={event => lobby.setQuery(event.target.value)} placeholder="搜索房间号 / 房主" /></label></nav>
        {state ?? (lobby.filteredRooms.length ? <div className="tr-room-list">{lobby.filteredRooms.map(renderRoom)}</div> : <div className="tr-empty"><Layers3 size={32} /><h3>铁路正在等第一位旅人。</h3><p>创建房间，邀请朋友或添加 AI。</p></div>)}
      </section><aside className="tr-lobby-aside">
        <section className="tr-join"><h3>朋友已经开好铁路？</h3><p>输入完整房间号，找到朋友的桌。</p><form onSubmit={event => { event.preventDefault(); page.open('join'); void page.find(); }}><input aria-label="查找房间号" value={page.code} onChange={event => page.setCode(event.target.value)} placeholder="输入完整房间号" /><ActionButton type="submit" aria-label="查找房间" disabled={!page.code.trim()}><ArrowRight size={17} /></ActionButton></form></section>
        <section className="tr-lobby-guide"><header><div><small>BEFORE YOU SET SAIL</small><h2>连接城市，收好车票。</h2></div><img src={kit} alt="原创旅行票夹" /></header><p>收集火车牌，修建铁路，完成私密目的地票。总分最高的旅人赢得这次旅程。</p><Link to="/game/tickettoride/guide">先看玩法<ArrowRight size={16} /></Link></section>
      </aside></div><footer className="tr-footer"><span>GAMEBUS · TICKET TO RIDE · CLASSIC USA</span><span>从一张车票，去你想去的远方。</span></footer>
    </div>}
    {page.panel === 'create' && <GameMobileCreateRoomDialog themeClassName="tickettoride-root" title="创建铁路房间" description="经典经典美国版，2–5 人，支持 AI 旅人。" visibility={visibility} onVisibilityChange={setVisibility} hint="每手 120 秒。超时会完成当前合法操作。" pending={page.action.pending} error={page.action.error && <Feedback error>{page.action.error}</Feedback>} onClose={page.close} onSubmit={() => void page.create()} />}
    {page.panel === 'share' && <GameMobileShareDialog themeClassName="tickettoride-root" gameName="TicketToRide · 铁路之旅" url={`${window.location.origin}/game/tickettoride`} color="#102e5b" background="#fff3dc" onClose={page.close} />}
    {page.panel === 'join' && <Dialog title="找到朋友的铁路" onClose={page.close} eyebrow="JOIN A TABLE" footer={page.foundRoom && <ActionButton variant="primary" disabled={!page.canEnterFound} onClick={page.enterFound}>进入铁路</ActionButton>}>
      {page.action.pending && <p>正在查找房间…</p>}{page.action.error && <Feedback error>{page.action.error}</Feedback>}{page.foundRoom && <p>#{page.foundRoom.roomID} · {roomOwnerProfile(page.foundRoom).name}的铁路</p>}
    </Dialog>}
  </AppShell>;
}
