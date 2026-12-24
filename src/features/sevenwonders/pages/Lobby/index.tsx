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
import { createSevenWondersRoom, lookupSevenWondersRoom } from '../../api/room';
import { AppShell, PlayerAvatar } from '../../components/AppShell';
import { bird, hero } from '../../components/Artwork';
import { Dialog } from '../../components/Dialog';
import { SevenWondersLoading } from '../../components/LoadingState';
import { useSevenWondersLobby } from '../../hooks/useSevenWondersLobby';
import type { SevenWondersRoom, Visibility } from '../../model/types';

const filters = [{ value: 'all', label: '全部' }, { value: 'joinable', label: '可加入' }, { value: 'playing', label: '对局中' }] as const;
const facts = [{ icon: <Users />, value: '2', label: '位领袖' }, { icon: <Layers3 />, value: '3', label: '个时代' }, { icon: <BookOpen />, value: '经典', label: '基础规则' }];
export default function Lobby() {
  const { isMobile } = useMobileViewport(); const navigate = useNavigate(); const profile = useAsyncResource(getProfile); const lobby = useSevenWondersLobby();
  const [visibility, setVisibility] = useState<Visibility>('public');
  const enter = (room: SevenWondersRoom) => navigate(`/game/sevenwonders/match?roomID=${encodeURIComponent(room.roomID)}`);
  const page = useGameLobbyPage({ initialDraft: 'public' as Visibility, createRoom: (_draft, signal) => createSevenWondersRoom(visibility, signal), enterCreated: created => navigate(`/game/sevenwonders/match?roomID=${encodeURIComponent(created.roomID)}`), lookupRoom: lookupSevenWondersRoom, enterRoom: enter, canEnter: room => roomEntry(room, { userID: profile.data?.id ?? '' }).allowed });
  const state = lobby.error ? <Feedback error>牌桌暂时无法连接。<ActionButton onClick={lobby.refresh}>重新连接</ActionButton></Feedback> : undefined;
  const renderRoom = (room: SevenWondersRoom) => {
    const owner = roomOwnerProfile(room); const entry = roomEntry(room, { userID: profile.data?.id ?? '' });
    return isMobile ? <GameMobileRoomCard key={room.roomID} roomID={room.roomID} ownerName={owner.name} ownerAvatar={<PlayerAvatar name={owner.name} avatar={owner.avatar} size={32} />} playerCount={room.roomPlayer.length} maxPlayers={room.maxPlayers} progress={{ current: room.progressCurrent ?? 0, total: room.progressTotal ?? 0, label: "时代牌进度" }} status={room.status === 'match' ? '等待入席' : '正在对决'} privateRoom={room.visibility === 'private'} actionLabel={entry.label} actionDisabled={!entry.allowed} onEnter={() => enter(room)} />
      : <article className="sw-room-card" key={room.roomID}><header><b>#{room.roomID}</b><span>{room.status === 'match' ? '等待入席' : '正在对决'}</span></header><div><PlayerAvatar name={owner.name} avatar={owner.avatar} /><h3>{owner.name}的牌桌</h3></div><footer><span>{room.visibility === 'private' ? '私密' : '公开'} · {room.roomPlayer.length} / {room.maxPlayers} 位领袖</span><ActionButton disabled={!entry.allowed} onClick={() => enter(room)}>{entry.label}<ArrowRight size={16} /></ActionButton></footer></article>;
  };
  const loading = !lobby.hasLoaded && !lobby.error || profile.loading && !profile.data;
  return <AppShell title="文明大厅" profile={profile.data}>{loading ? <SevenWondersLoading /> : isMobile ? <GameMobileLobby eyebrow="7 WONDERS DUEL" title={<>两座文明，<br />一个时代。</>} description="军事、科技与文明，三条通往胜利的道路。选择一张牌，决定文明的未来。" media={<img src={hero} alt="原型原创地中海文明海岸" />} caption="TWO CITIES. ONE CIVILIZATION." facts={facts} browserEyebrow="YOUR NEXT TABLE" browserTitle="挑一张牌桌，开始对决。" roomCount={`${lobby.rooms.length} 个可见房间`} filters={filters} filter={lobby.filter} onFilterChange={lobby.setFilter} query={lobby.query} onQueryChange={lobby.setQuery} rooms={lobby.filteredRooms} renderRoom={renderRoom} onCreate={() => page.open('create')} onShare={() => page.open('share')} joinCode={page.code} onJoinCodeChange={page.setCode} onJoin={() => { page.open('join'); void page.find(); }} error={state} footer={<small>GAMEBUS · 7 WONDERS DUEL</small>} />
    : <div className="sw-lobby">
      <section className="sw-lobby-hero"><img src={hero} alt="原型原创地中海文明海岸" /><div><small>7 WONDERS DUEL</small><h1>两座文明，<br />一个时代。</h1><p>建造奇迹，发展科技，推进军力。与朋友在三个时代里展开对决。</p><nav><ActionButton variant="primary" onClick={() => page.open('create')}><Plus size={18} />创建房间</ActionButton><ActionButton onClick={() => page.open('share')}><Share2 size={17} />分享游戏</ActionButton></nav></div></section>
      <div className="sw-facts">{facts.map(fact => <span key={fact.label}>{fact.icon}<b>{fact.value}</b><small>{fact.label}</small></span>)}</div>
      <div className="sw-lobby-body"><section className="sw-browser">
        <header><div><small>YOUR NEXT TABLE</small><h2>挑一张牌桌，开始对决。</h2></div><span>{lobby.rooms.length} 个可见房间</span></header>
        <nav>{filters.map(filter => <button type="button" key={filter.value} aria-pressed={lobby.filter === filter.value} onClick={() => lobby.setFilter(filter.value)}>{filter.label}</button>)}<label><Search size={16} /><input aria-label="搜索房间号或房主" value={lobby.query} onChange={event => lobby.setQuery(event.target.value)} placeholder="搜索房间号 / 房主" /></label></nav>
        {state ?? (lobby.filteredRooms.length ? <div className="sw-room-list">{lobby.filteredRooms.map(renderRoom)}</div> : <div className="sw-empty"><Layers3 size={32} /><h3>牌桌正在等第一位领袖。</h3><p>创建房间，邀请朋友或添加 AI。</p></div>)}
      </section><aside className="sw-lobby-aside">
        <section className="sw-join"><h3>朋友已经开好牌桌？</h3><p>输入完整房间号，找到朋友的桌。</p><form onSubmit={event => { event.preventDefault(); page.open('join'); void page.find(); }}><input aria-label="查找房间号" value={page.code} onChange={event => page.setCode(event.target.value)} placeholder="输入完整房间号" /><ActionButton type="submit" aria-label="查找房间" disabled={!page.code.trim()}><ArrowRight size={17} /></ActionButton></form></section>
        <section className="sw-lobby-guide"><header><div><small>BEFORE YOUR FIRST AGE</small><h2>选择一张，改变时代。</h2></div><img src={bird} alt="原型原创文明建筑" /></header><p>取走未被遮盖的牌，建造建筑、换取金币或修建奇迹。每一个选择，都为文明留下方向。</p><Link to="/game/sevenwonders/guide">先看玩法<ArrowRight size={16} /></Link></section>
      </aside></div><footer className="sw-footer"><span>GAMEBUS · 7 WONDERS DUEL</span><span>两座文明，一个时代。</span></footer>
    </div>}
    {page.panel === 'create' && <GameMobileCreateRoomDialog themeClassName="sevenwonders-root" title="创建文明牌桌" description="经典基础版，两位玩家准备后开始奇迹选秀。" visibility={visibility} onVisibilityChange={setVisibility} hint="每次决定 60 秒，超时由 AI 完成当前合法操作。" pending={page.action.pending} error={page.action.error && <Feedback error>{page.action.error}</Feedback>} onClose={page.close} onSubmit={() => void page.create()} />}
    {page.panel === 'share' && <GameMobileShareDialog themeClassName="sevenwonders-root" gameName="SevenWonders · 七大奇迹：对决" url={`${window.location.origin}/game/sevenwonders`} color="#102e5b" background="#fff3dc" onClose={page.close} />}
    {page.panel === 'join' && <Dialog title="找到朋友的牌桌" onClose={page.close} eyebrow="JOIN A TABLE" footer={page.foundRoom && <ActionButton variant="primary" disabled={!page.canEnterFound} onClick={page.enterFound}>进入牌桌</ActionButton>}>
      {page.action.pending && <p>正在查找房间…</p>}{page.action.error && <Feedback error>{page.action.error}</Feedback>}{page.foundRoom && <p>#{page.foundRoom.roomID} · {roomOwnerProfile(page.foundRoom).name}的牌桌</p>}
    </Dialog>}
  </AppShell>;
}
