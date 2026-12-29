import { GameSelect } from '@/components/GameUI/GameSelect';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Clock, Gem } from 'lucide-react';
import { GameLobbyPage } from '@/components/GameUI/GamePublicPages';
import { GameRoomCard } from '@/components/GameUI/GameRoomCard';
import { GameMobileCreateRoomDialog, GameMobileShareDialog } from '@/components/GameUI/GamePublicMobile';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { Feedback } from '@/components/GameUI/Panel';
import { getProfile } from '@/features/game-core/api/auth';
import { createGameRoom, listGameRooms, lookupGameRoom } from '@/features/game-core/api/room';
import { useGameLobbyPage } from '@/features/game-core/hooks/useGameLobbyPage';
import { useLobbyRooms } from '@/features/game-core/hooks/useLobbyRooms';
import { roomEntry, roomOwnerName, roomOwnerProfile, type LobbyRoomLike } from '@/features/game-core/model/room';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { Shell, Avatar, Dialog, Loading } from '../components/Shell';
import miner from '../assets/characters/miner.png';
const loadRooms = async (signal: AbortSignal) => (await listGameRooms<LobbyRoomLike>('goldminer', { signal, authFailure: 'redirect' })).rooms;
const mapError = () => ({ message: '矿场大厅暂时无法连接', code: '' });
const filters = [{ value: 'all', label: '全部' }, { value: 'joinable', label: '可加入' }, { value: 'playing', label: '进行中' }] as const;
export default function Lobby() {
    const navigate = useNavigate(), profile = useAsyncResource(getProfile);
    const lobby = useLobbyRooms<LobbyRoomLike>({ loadRooms, getOwnerName: roomOwnerName, mapError });
    const [capacity, setCapacity] = useState(8);
    const [visibility, setVisibility] = useState<'public' | 'private'>('public');
    const enter = (r: LobbyRoomLike) => navigate(`/game/goldminer/match?roomID=${encodeURIComponent(r.roomID)}`);
    const page = useGameLobbyPage({ initialDraft: 'public' as const, createRoom: (_draft, signal) => createGameRoom('goldminer', { visibility, maxPlayers: capacity }, { signal, authFailure: 'redirect' }), enterCreated: r => navigate(`/game/goldminer/match?roomID=${encodeURIComponent(r.roomID)}`), lookupRoom: (id, signal) => lookupGameRoom<LobbyRoomLike>('goldminer', id, { signal, authFailure: 'redirect' }), enterRoom: enter, canEnter: r => roomEntry(r, { userID: profile.data?.id ?? '' }).allowed });
    return <Shell title="矿友营地" profile={profile.data}>{!lobby.hasLoaded && !lobby.error ? <Loading /> : <GameLobbyPage eyebrow="GOLD MINER ONLINE" title={<>瞄准金脉，<br />一起开工。</>} description="合作汇总财富达标，或同图争夺最多现金。" media={<img src={miner} alt="经典白胡子矿工"/>} facts={[{ icon: <Users />, value: '1–8', label: '位矿友' }, { icon: <Clock />, value: '60秒', label: '每回合' }, { icon: <Gem />, value: '双模式', label: '合作 / 对抗' }]} browserTitle="找到矿友，一起下钩" browserEyebrow="YOUR NEXT MINE" roomCount={`${lobby.rooms.length} 个房间`} filters={filters} filter={lobby.filter} onFilterChange={lobby.setFilter} query={lobby.query} onQueryChange={lobby.setQuery} rooms={lobby.filteredRooms} renderRoom={r => { const o = roomOwnerProfile(r), entry = roomEntry(r, { userID: profile.data?.id ?? '' }); return <GameRoomCard key={r.roomID} roomID={r.roomID} ownerName={o.name} ownerAvatar={<Avatar name={o.name} avatar={o.avatar}/>} playerCount={r.roomPlayer.length} maxPlayers={r.maxPlayers} privateRoom={r.visibility === 'private'} status={r.status === 'match' ? '等待开工' : '正在采矿'} progress={r.progressTotal ? { current: r.progressCurrent ?? 0, total: r.progressTotal, label: '已完成回合' } : undefined} actionLabel={entry.label} actionDisabled={!entry.allowed} onEnter={() => enter(r)}/>; }} onCreate={() => page.open('create')} onShare={() => page.open('share')} joinCode={page.code} onJoinCodeChange={page.setCode} onJoin={() => { page.open('join'); void page.find(); }} error={lobby.error ? <Feedback error>矿场大厅暂时无法连接。<ActionButton onClick={lobby.refresh}>重试</ActionButton></Feedback> : undefined} footer={<small>GAMEBUS · GOLD MINER</small>}/>}
    {page.panel === 'create' && <GameMobileCreateRoomDialog themeClassName="goldminer-root" title="创建矿场" hint="模式在准备房由房主选择，全员准备后开工。" description="合作1–8人，对抗2–8人；模式在准备房选择，支持AI矿友。" visibility={visibility} onVisibilityChange={setVisibility} fields={<div className="gm-fields"><label>矿场席位<GameSelect label="矿场席位" value={String(capacity)} onChange={value => setCapacity(Number(value))} options={[1,2,3,4,5,6,7,8].map(n => ({value:String(n),label:`${n}人`}))}/></label></div>} pending={page.action.pending} error={page.action.error && <Feedback error>{page.action.error}</Feedback>} onClose={page.close} onSubmit={() => void page.create()}/>}
    {page.panel === 'share' && <GameMobileShareDialog themeClassName="goldminer-root" gameName="黄金矿工" url={`${location.origin}/game/goldminer`} color="#ffe333" background="#080705" onClose={page.close}/>}
    {page.panel === 'join' && <Dialog title="加入朋友的矿场" onClose={page.close} footer={page.foundRoom && <ActionButton variant="primary" disabled={!page.canEnterFound} onClick={page.enterFound}>进入矿场</ActionButton>}>{page.action.pending && <p>正在查找房间…</p>}{page.action.error && <Feedback error>{page.action.error}</Feedback>}{page.foundRoom && <p>房间 {page.foundRoom.roomID}</p>}</Dialog>}</Shell>;
}
