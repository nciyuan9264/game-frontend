import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GameSelect } from '@/components/GameUI/GameSelect';
import { Flag, Sparkles, Users } from 'lucide-react';
import { GameLobbyPage } from '@/components/GameUI/GamePublicPages';
import { GameMobileCreateRoomDialog, GameMobileShareDialog } from '@/components/GameUI/GamePublicMobile';
import { GameRoomCard, ResponsiveDialog } from '@/components/GameUI/GameUI';
import { ActionButton } from "@/components/GameUI/ActionButton";
import { Feedback } from '@/components/GameUI/Panel';
import { getProfile } from '@/features/game-core/api/auth';
import { useGameLobbyPage } from '@/features/game-core/hooks/useGameLobbyPage';
import { useLobbyRooms } from '@/features/game-core/hooks/useLobbyRooms';
import { roomEntry, roomOwnerProfile, type LobbyRoomLike } from '@/features/game-core/model/room';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { createHunaoRoom, listHunaoRooms, lookupHunaoRoom } from '../../api/room';
import { Avatar, Loading, Shell } from '../../components/Shell';
import hero from '../../assets/hero.webp';
const loadRooms = async (signal: AbortSignal) => (await listHunaoRooms(signal)).rooms;
const getOwnerName = (room: LobbyRoomLike) => roomOwnerProfile(room).name;
const filters = [{ value: 'all', label: '全部房间' }, { value: 'joinable', label: '可加入' }, { value: 'playing', label: '比赛中' }] as const;
export default function Lobby() {
  const navigate = useNavigate(), profile = useAsyncResource(getProfile), lobby = useLobbyRooms({ loadRooms, getOwnerName });
  const [visibility, setVisibility] = useState<'public' | 'private'>('public'), [maxPlayers, setMaxPlayers] = useState(4);
  const enter = (room: LobbyRoomLike) => navigate(`/game/hunao/match?roomID=${encodeURIComponent(room.roomID)}`);
  const page = useGameLobbyPage({ initialDraft: 'public', createRoom: (_draft, signal) => createHunaoRoom(visibility, maxPlayers, signal), enterCreated: created => navigate(`/game/hunao/match?roomID=${encodeURIComponent(created.roomID)}`), lookupRoom: lookupHunaoRoom, enterRoom: enter, canEnter: room => roomEntry(room, { userID: profile.data?.id ?? '' }).allowed });
  const renderRoom = (room: LobbyRoomLike) => { const owner = roomOwnerProfile(room), entry = roomEntry(room, { userID: profile.data?.id ?? '' }); return <GameRoomCard key={room.roomID} roomID={room.roomID} ownerName={owner.name} ownerAvatar={<Avatar name={owner.name} avatar={owner.avatar} size={32} />} playerCount={room.roomPlayer.length} maxPlayers={room.maxPlayers} progress={room.progressTotal ? { current: room.progressCurrent ?? 0, total: room.progressTotal, label: '已完成比赛' } : undefined} status={room.status === 'match' ? '等待队友' : '正在比赛'} privateRoom={room.visibility === 'private'} actionLabel={entry.label} actionDisabled={!entry.allowed} onEnter={() => enter(room)} />; };
  return <Shell title="运动会大厅" profile={profile.data}>{!lobby.hasLoaded && !lobby.error ? <Loading /> : <GameLobbyPage eyebrow="THE WEIRD TEAM CLUB" title={<>怪队友到齐，<br />意外才开场。</>} description="招募四名选手，赢下四场比赛。" media={<img src={hero} alt="怪队友开跑插画" />} facts={[{ icon: <Users />, value: '3–6', label: '位玩家' }, { icon: <Sparkles />, value: '36', label: '名选手' }, { icon: <Flag />, value: '4', label: '场比赛' }]} browserEyebrow="YOUR NEXT RACE" browserTitle="找个队伍，一起开跑。" roomCount={`${lobby.rooms.length} 个可见房间`} filters={filters} filter={lobby.filter} onFilterChange={lobby.setFilter} query={lobby.query} onQueryChange={lobby.setQuery} rooms={lobby.filteredRooms} renderRoom={renderRoom} onCreate={() => page.open('create')} onShare={() => page.open('share')} joinCode={page.code} onJoinCodeChange={page.setCode} onJoin={() => { page.open('join'); void page.find(); }} error={lobby.error ? <Feedback error>房间暂时无法加载。<ActionButton onClick={lobby.refresh}>重试</ActionButton></Feedback> : undefined} />}
    {page.panel === 'create' && <GameMobileCreateRoomDialog themeClassName="hunao-root" title="创建运动会房间" description="标准 3–6 人，36 名基础选手。" visibility={visibility} onVisibilityChange={setVisibility} fields={<label className="hn-form-field">参赛席位<GameSelect label="参赛席位" value={String(maxPlayers)} onChange={value => setMaxPlayers(Number(value))} options={[3, 4, 5, 6].map(n => ({ value: String(n), label: `${n} 人运动会` }))} /></label>} hint="房主可在准备房选择经典选秀或随机组队。" pending={page.action.pending} error={page.action.error && <Feedback error>{page.action.error}</Feedback>} onClose={page.close} onSubmit={() => void page.create()} />}
    {page.panel === 'share' && <GameMobileShareDialog themeClassName="hunao-root" gameName="胡闹运动会" url={`${location.origin}/game/hunao`} color="#25332d" background="#f7f6ef" onClose={page.close} />}
    {page.panel === 'join' && <ResponsiveDialog themeClassName="hunao-root" title="找到朋友的运动会" onClose={page.close} footer={page.foundRoom && <ActionButton variant="primary" disabled={!page.canEnterFound} onClick={page.enterFound}>进入房间</ActionButton>}>{page.action.pending && <p>正在查找房间…</p>}{page.action.error && <Feedback error>{page.action.error}</Feedback>}{page.foundRoom && <p>#{page.foundRoom.roomID} · {roomOwnerProfile(page.foundRoom).name}的运动会</p>}</ResponsiveDialog>}
  </Shell>;
}
