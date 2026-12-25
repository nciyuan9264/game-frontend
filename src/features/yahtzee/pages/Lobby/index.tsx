import { GameSelect } from '@/components/GameUI/GameSelect';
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
import { createYahtzeeRoom, lookupYahtzeeRoom } from '../../api/room';
import { AppShell, PlayerAvatar } from '../../components/AppShell';
import { bird, hero } from '../../components/Artwork';
import { YahtzeeLoading } from '../../components/LoadingState';
import { useYahtzeeLobby } from '../../hooks/useYahtzeeLobby';
import type { YahtzeeRoom, Visibility } from '../../model/types';

const filters = [{ value: 'all', label: '全部' }, { value: 'joinable', label: '可加入' }, { value: 'playing', label: '对局中' }] as const;
const facts = [{ icon: <Users />, value: '1–4', label: '位玩家' }, { icon: <Layers3 />, value: '13', label: '项计分' }, { icon: <BookOpen />, value: '经典', label: '经典版' }];
export default function Lobby() {
   const navigate = useNavigate(); const profile = useAsyncResource(getProfile); const lobby = useYahtzeeLobby();
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [visibility, setVisibility] = useState<Visibility>('public');
  const enter = (room: YahtzeeRoom) => navigate(`/game/yahtzee/match?roomID=${encodeURIComponent(room.roomID)}`);
  const page = useGameLobbyPage({ initialPanel: new URLSearchParams(window.location.search).get('create') === '1' ? 'create' : undefined, initialDraft: 'public' as Visibility, createRoom: (_draft, signal) => createYahtzeeRoom(visibility, signal, maxPlayers), enterCreated: created => navigate(`/game/yahtzee/match?roomID=${encodeURIComponent(created.roomID)}`), lookupRoom: lookupYahtzeeRoom, enterRoom: enter, canEnter: room => roomEntry(room, { userID: profile.data?.id ?? '' }).allowed });
  const state = lobby.error ? <Feedback error>骰桌暂时无法连接。<ActionButton onClick={lobby.refresh}>重新连接</ActionButton></Feedback> : undefined;
  const renderRoom = (room: YahtzeeRoom) => {
    const owner = roomOwnerProfile(room); const entry = roomEntry(room, { userID: profile.data?.id ?? '' });
    return <GameRoomCard key={room.roomID} roomID={room.roomID} ownerName={owner.name} ownerAvatar={<PlayerAvatar name={owner.name} avatar={owner.avatar} size={32} />} playerCount={room.roomPlayer.length} maxPlayers={room.maxPlayers} progress={room.progressTotal && room.progressTotal > 0 ? { current: room.progressCurrent ?? 0, total: room.progressTotal, label: '已填计分类别' } : undefined} status={room.status === 'match' ? '等待入席' : '正在对局'} privateRoom={room.visibility === 'private'} actionLabel={entry.label} actionDisabled={!entry.allowed} onEnter={() => enter(room)} />;
  };
  const loading = !lobby.hasLoaded && !lobby.error || profile.loading && !profile.data;
  return <AppShell title="骰桌大厅" profile={profile.data}>{loading ? <YahtzeeLoading /> : <GameLobbyPage eyebrow="YAHTZEE DICE TABLE" title={<>好运要掷。<br />好分要想。</>} description="五颗骰子，三次机会。留下你喜欢的，再给好运一次机会。" media={<img src={hero} alt="原创陶土骰杯与五颗骰子" />} caption="ROLL. KEEP. MAKE IT COUNT." facts={facts} browserEyebrow="YOUR NEXT TABLE" browserTitle="找到房间，一起上桌。" roomCount={`${lobby.rooms.length} 个可见房间`} filters={filters} filter={lobby.filter} onFilterChange={lobby.setFilter} query={lobby.query} onQueryChange={lobby.setQuery} rooms={lobby.filteredRooms} renderRoom={renderRoom} onCreate={() => page.open('create')} onShare={() => page.open('share')} joinCode={page.code} onJoinCodeChange={page.setCode} onJoin={() => { page.open('join'); void page.find(); }} error={state} footer={<small>GAMEBUS · YAHTZEE DICE TABLE</small>} desktopAside={<><section className="yz-lobby-guide"><header><div><small>BEFORE YOUR FIRST ROLL</small><h2>三次机会，十三个决定。</h2></div><img src={bird} alt="原创小骰子向导" /></header><p>保留骰子，选择计分类别，确认才入账。十三项全部填完，总分最高的人获胜。</p><Link to="/game/yahtzee/guide">先看玩法<ArrowRight size={16} /></Link></section></>} />}
    {page.panel === 'create' && <GameMobileCreateRoomDialog themeClassName="yahtzee-root" title="创建骰桌房间" description="经典规则，1–4 人；单人挑战、好友或 AI 同桌。" visibility={visibility} onVisibilityChange={setVisibility} fields={<label className="yz-create-seats">房间席位<GameSelect label="房间席位" value={String(maxPlayers)} onChange={value => setMaxPlayers(Number(value))} options={[1,2,3,4].map(n=>({value:String(n),label:n===1?'单人挑战':`${n} 人骰桌`}))} align="end" /></label>} hint="每手 120 秒，最多掷三次；超时由 AI 代为完成合法计分。" disabled={!profile.data} pending={page.action.pending} error={page.action.error && <Feedback error>{page.action.error}</Feedback>} onClose={page.close} onSubmit={() => void page.create()} />}
    {page.panel === 'share' && <GameMobileShareDialog themeClassName="yahtzee-root" gameName="Yahtzee! 好运骰桌" url={`${window.location.origin}/game/yahtzee`} color="#143b30" background="#f6ecd2" onClose={page.close} />}
    {page.panel === 'join' && <GameRoomLookupDialog themeClassName="yahtzee-root" code={page.code} onCodeChange={page.setCode} room={page.foundRoom} userID={profile.data?.id ?? ''} pending={page.action.pending} error={page.action.error} onFind={() => void page.find()} onEnter={() => { page.enterFound(); }} onClose={page.closeLookup} renderAvatar={(name, avatar) => <PlayerAvatar name={name} avatar={avatar} size={36} />} />}
  </AppShell>;
}
