import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Leaf, Users } from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameLobbyPage } from '@/components/GameUI/GamePublicPages';
import { GameMobileCreateRoomDialog, GameMobileShareDialog } from '@/components/GameUI/GamePublicMobile';
import { GameResourceState } from '@/components/GameUI/GameResourceState';
import { GameRoomCard } from '@/components/GameUI/GameRoomCard';
import { getProfile } from '@/features/game-core/api/auth';
import { useGameLobbyPage } from '@/features/game-core/hooks/useGameLobbyPage';
import { useLobbyRooms } from '@/features/game-core/hooks/useLobbyRooms';
import { roomEntry, roomOwnerProfile } from '@/features/game-core/model/room';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { createCascadiaRoom, listCascadiaRooms, lookupCascadiaRoom } from '../api/room';
import { AppShell, Dialog, Loading, PlayerAvatar } from '../components/Shell';
import { ANIMALS, type CascadiaRoom, type Visibility } from '../model/types';
import { Token } from '../components/Artwork';
import { landscape } from '../assets/illustrations';
const filters = [{ value: 'all', label: '全部' }, { value: 'joinable', label: '可加入' }, { value: 'playing', label: '对局中' }] as const;
const loadRooms = async (signal: AbortSignal) => (await listCascadiaRooms(signal)).rooms ?? [];
const getOwner = (room: CascadiaRoom) => roomOwnerProfile(room).name;
const mapError = () => ({ message: '旅程大厅暂时无法连接。', code: '' });
export default function Lobby() {
  const navigate = useNavigate(); const profile = useAsyncResource(getProfile);
  const lobby = useLobbyRooms<CascadiaRoom>({ loadRooms, getOwnerName: getOwner, mapError });
  const [visibility, setVisibility] = useState<Visibility>('public'); const [capacity, setCapacity] = useState(4);
  const enter = (room: { roomID: string }) => navigate(`/game/cascadia/match?roomID=${encodeURIComponent(room.roomID)}`);
  const page = useGameLobbyPage({ initialDraft: 'public' as Visibility, createRoom: (_draft, signal) => createCascadiaRoom(visibility, capacity, signal), enterCreated: enter, lookupRoom: lookupCascadiaRoom, enterRoom: enter, canEnter: room => roomEntry(room, { userID: profile.data?.id ?? '' }).allowed });
  return <AppShell title="探索大厅" profile={profile.data}>
    {!lobby.hasLoaded && !lobby.error ? <Loading /> : <GameLobbyPage media={<img src={landscape} alt="卡塞卡地亚山河" />} eyebrow="THE PACIFIC NORTHWEST" title="山川相连，万物自有归处。" description="拼接一片属于你的山野，让每一种生命找到自己的家。" facts={[{ icon: <Users />, value: '1–4', label: '位旅行者' }, { icon: <Leaf />, value: '20', label: '手山野选择' }, { icon: <BookOpen />, value: 'A–D', label: '动物计分卡' }]} browserEyebrow="FIND YOUR COMPANY" browserTitle="找一桌，一起走进山野。" filters={filters} filter={lobby.filter} onFilterChange={lobby.setFilter} query={lobby.query} onQueryChange={lobby.setQuery} rooms={lobby.filteredRooms} roomCount={`${lobby.rooms.length} 个可见房间`} renderRoom={room => { const owner = roomOwnerProfile(room); const entry = roomEntry(room, { userID: profile.data?.id ?? '' }); return <GameRoomCard roomID={room.roomID} ownerName={owner.name} ownerAvatar={<PlayerAvatar name={owner.name} avatar={owner.avatar} />} playerCount={room.roomPlayer.length} maxPlayers={room.maxPlayers} privateRoom={room.visibility === 'private'} status={room.status === 'match' ? '等待同行' : '山野之中'} actionLabel={entry.label} actionDisabled={!entry.allowed} onEnter={() => enter(room)} progress={room.progressTotal && room.progressTotal > 0 ? { current: room.progressCurrent ?? 0, total: room.progressTotal, label: `${room.progressCurrent ?? 0} / ${room.progressTotal} 手` } : undefined} />; }} error={lobby.error ? <GameResourceState kind="error" title="旅程大厅暂时无法连接。" actionLabel="重新连接" onAction={lobby.refresh} /> : undefined} onCreate={() => page.open('create')} onShare={() => page.open('share')} joinCode={page.code} onJoinCodeChange={page.setCode} onJoin={() => { page.open('join'); void page.find(); }} desktopAside={<section className="cascadia-field-guide"><small>BEFORE YOUR FIRST STEP</small><h2>选一组，拼一块，为动物安一个家。</h2><div>{ANIMALS.map(animal => <Token key={animal} animal={animal} label />)}</div><Link to="/game/cascadia/guide">翻开自然图鉴</Link></section>} footer={<small>GAMEBUS · A LANDSCAPE WORTH SHARING</small>} />}
    {page.panel === 'create' && <GameMobileCreateRoomDialog themeClassName="cascadia-root" title="创建山野旅程" description="单人漫游，或与好友和 AI 一起同行。每位旅行者二十手。" visibility={visibility} onVisibilityChange={setVisibility} fields={<div className="cascadia-capacity" role="group" aria-label="旅程人数">{[1, 2, 3, 4].map(n => <ActionButton key={n} aria-pressed={capacity === n} onClick={() => setCapacity(n)}>{n === 1 ? '单人' : `${n} 人`}</ActionButton>)}</div>} hint="默认使用 A 组计分；准备房可选择每种动物的 A–D 卡。每手 60 秒。" pending={page.action.pending} error={page.action.error} onClose={page.close} onSubmit={() => void page.create()} />}
    {page.panel === 'share' && <GameMobileShareDialog themeClassName="cascadia-root" gameName="卡塞卡地亚之旅" url={`${window.location.origin}/game/cascadia`} color="#d8bb7e" background="#142e25" onClose={page.close} />}
    {page.panel === 'join' && <Dialog title="找到同行者的旅程" onClose={page.close} footer={page.foundRoom && <ActionButton variant="primary" disabled={!page.canEnterFound} onClick={page.enterFound}>进入房间</ActionButton>}>{page.action.pending && <p>正在查找房间…</p>}{page.action.error && <p role="alert">{page.action.error}</p>}{page.foundRoom && <p>#{page.foundRoom.roomID} · {roomOwnerProfile(page.foundRoom).name}的旅程</p>}</Dialog>}
  </AppShell>;
}
