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
import { createYahtzeeRoom, lookupYahtzeeRoom } from '../../api/room';
import { AppShell, PlayerAvatar } from '../../components/AppShell';
import { bird, hero } from '../../components/Artwork';
import { Dialog } from '../../components/Dialog';
import { YahtzeeLoading } from '../../components/LoadingState';
import { useYahtzeeLobby } from '../../hooks/useYahtzeeLobby';
import type { YahtzeeRoom, Visibility } from '../../model/types';

const filters = [{ value: 'all', label: '全部' }, { value: 'joinable', label: '可加入' }, { value: 'playing', label: '对局中' }] as const;
const facts = [{ icon: <Users />, value: '1–4', label: '位玩家' }, { icon: <Layers3 />, value: '13', label: '项计分' }, { icon: <BookOpen />, value: '经典', label: '经典版' }];
export default function Lobby() {
  const { isMobile } = useMobileViewport(); const navigate = useNavigate(); const profile = useAsyncResource(getProfile); const lobby = useYahtzeeLobby();
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [visibility, setVisibility] = useState<Visibility>('public');
  const enter = (room: YahtzeeRoom) => navigate(`/game/yahtzee/match?roomID=${encodeURIComponent(room.roomID)}`);
  const page = useGameLobbyPage({ initialDraft: 'public' as Visibility, createRoom: (_draft, signal) => createYahtzeeRoom(visibility, signal, maxPlayers), enterCreated: created => navigate(`/game/yahtzee/match?roomID=${encodeURIComponent(created.roomID)}`), lookupRoom: lookupYahtzeeRoom, enterRoom: enter, canEnter: room => roomEntry(room, { userID: profile.data?.id ?? '' }).allowed });
  const state = lobby.error ? <Feedback error>骰桌暂时无法连接。<ActionButton onClick={lobby.refresh}>重新连接</ActionButton></Feedback> : undefined;
  const renderRoom = (room: YahtzeeRoom) => {
    const owner = roomOwnerProfile(room); const entry = roomEntry(room, { userID: profile.data?.id ?? '' });
    return isMobile ? <GameMobileRoomCard key={room.roomID} roomID={room.roomID} ownerName={owner.name} ownerAvatar={<PlayerAvatar name={owner.name} avatar={owner.avatar} size={32} />} playerCount={room.roomPlayer.length} maxPlayers={room.maxPlayers} progress={room.progressTotal && room.progressTotal > 0 ? { current: room.progressCurrent ?? 0, total: room.progressTotal, label: '已填计分类别' } : undefined} status={room.status === 'match' ? '等待入席' : '正在对局'} privateRoom={room.visibility === 'private'} actionLabel={entry.label} actionDisabled={!entry.allowed} onEnter={() => enter(room)} />
      : <article className="yz-room-card" key={room.roomID}><header><b>#{room.roomID}</b><span>{room.status === 'match' ? '等待入席' : '正在对局'}</span></header><div><PlayerAvatar name={owner.name} avatar={owner.avatar} /><h3>{owner.name}的骰桌</h3></div>{room.progressTotal && room.progressTotal > 0 ? <div className="yz-room-progress"><small>已填 {room.progressCurrent ?? 0} / {room.progressTotal} 项</small><progress max={room.progressTotal} value={room.progressCurrent ?? 0} /></div> : null}<footer><span>{room.visibility === 'private' ? '私密' : '公开'} · {room.roomPlayer.length} / {room.maxPlayers} 位玩家</span><ActionButton disabled={!entry.allowed} onClick={() => enter(room)}>{entry.label}<ArrowRight size={16} /></ActionButton></footer></article>;
  };
  const loading = !lobby.hasLoaded && !lobby.error || profile.loading && !profile.data;
  return <AppShell title="骰桌大厅" profile={profile.data}>{loading ? <YahtzeeLoading /> : isMobile ? <GameMobileLobby eyebrow="YAHTZEE DICE TABLE" title={<>好运要掷。<br />好分要想。</>} description="五颗骰子，三次机会。留下你喜欢的，再给好运一次机会。" media={<img src={hero} alt="原创陶土骰杯与五颗骰子" />} caption="ROLL. KEEP. MAKE IT COUNT." facts={facts} browserEyebrow="YOUR NEXT TABLE" browserTitle="找到房间，一起上桌。" roomCount={`${lobby.rooms.length} 个可见房间`} filters={filters} filter={lobby.filter} onFilterChange={lobby.setFilter} query={lobby.query} onQueryChange={lobby.setQuery} rooms={lobby.filteredRooms} renderRoom={renderRoom} onCreate={() => page.open('create')} onShare={() => page.open('share')} joinCode={page.code} onJoinCodeChange={page.setCode} onJoin={() => { page.open('join'); void page.find(); }} error={state} footer={<small>GAMEBUS · YAHTZEE DICE TABLE</small>} />
    : <div className="yz-lobby">
      <section className="yz-lobby-hero"><img src={hero} alt="原创陶土骰杯与五颗骰子" /><div><small>YAHTZEE DICE TABLE</small><h1>好运要掷。<br />好分要想。</h1><p>五颗骰子，三次机会。留好，再给好运一次机会。</p><nav><ActionButton variant="primary" onClick={() => page.open('create')}><Plus size={18} />创建房间</ActionButton><ActionButton onClick={() => page.open('share')}><Share2 size={17} />分享游戏</ActionButton></nav></div></section>
      <div className="yz-facts">{facts.map(fact => <span key={fact.label}>{fact.icon}<b>{fact.value}</b><small>{fact.label}</small></span>)}</div>
      <div className="yz-lobby-body"><section className="yz-browser">
        <header><div><small>YOUR NEXT TABLE</small><h2>找到房间，一起上桌。</h2></div><span>{lobby.rooms.length} 个可见房间</span></header>
        <nav>{filters.map(filter => <button type="button" key={filter.value} aria-pressed={lobby.filter === filter.value} onClick={() => lobby.setFilter(filter.value)}>{filter.label}</button>)}<label><Search size={16} /><input aria-label="搜索房间号或房主" value={lobby.query} onChange={event => lobby.setQuery(event.target.value)} placeholder="搜索房间号 / 房主" /></label></nav>
        {state ?? (lobby.filteredRooms.length ? <div className="yz-room-list">{lobby.filteredRooms.map(renderRoom)}</div> : <div className="yz-empty"><Layers3 size={32} /><h3>骰桌正在等第一位玩家。</h3><p>创建房间，邀请朋友或添加 AI。</p></div>)}
      </section><aside className="yz-lobby-aside">
        <section className="yz-join"><h3>朋友已经开好骰桌？</h3><p>输入完整房间号，找到朋友的桌。</p><form onSubmit={event => { event.preventDefault(); page.open('join'); void page.find(); }}><input aria-label="查找房间号" value={page.code} onChange={event => page.setCode(event.target.value)} placeholder="输入完整房间号" /><ActionButton type="submit" aria-label="查找房间" disabled={!page.code.trim()}><ArrowRight size={17} /></ActionButton></form></section>
        <section className="yz-lobby-guide"><header><div><small>BEFORE YOUR FIRST ROLL</small><h2>三次机会，十三个决定。</h2></div><img src={bird} alt="原创小骰子向导" /></header><p>保留骰子，选择计分类别，确认才入账。十三项全部填完，总分最高的人获胜。</p><Link to="/game/yahtzee/guide">先看玩法<ArrowRight size={16} /></Link></section>
      </aside></div><footer className="yz-footer"><span>GAMEBUS · YAHTZEE DICE TABLE</span><span>好运要掷，好分要想。</span></footer>
    </div>}
    {page.panel === 'create' && <GameMobileCreateRoomDialog themeClassName="yahtzee-root" title="创建骰桌房间" description="经典规则，1–4 人；单人挑战、好友或 AI 同桌。" visibility={visibility} onVisibilityChange={setVisibility} fields={<label className="yz-create-seats">房间席位<select aria-label="房间席位" value={maxPlayers} onChange={event => setMaxPlayers(Number(event.target.value))}>{[1, 2, 3, 4].map(n => <option key={n} value={n}>{n === 1 ? '单人挑战' : `${n} 人骰桌`}</option>)}</select></label>} hint="每手 120 秒，最多掷三次；超时由 AI 代为完成合法计分。" pending={page.action.pending} error={page.action.error && <Feedback error>{page.action.error}</Feedback>} onClose={page.close} onSubmit={() => void page.create()} />}
    {page.panel === 'share' && <GameMobileShareDialog themeClassName="yahtzee-root" gameName="Yahtzee! 好运骰桌" url={`${window.location.origin}/game/yahtzee`} color="#143b30" background="#f6ecd2" onClose={page.close} />}
    {page.panel === 'join' && <Dialog title="找到朋友的骰桌" onClose={page.close} eyebrow="JOIN A TABLE" footer={page.foundRoom && <ActionButton variant="primary" disabled={!page.canEnterFound} onClick={page.enterFound}>进入骰桌</ActionButton>}>
      {page.action.pending && <p>正在查找房间…</p>}{page.action.error && <Feedback error>{page.action.error}</Feedback>}{page.foundRoom && <p>#{page.foundRoom.roomID} · {roomOwnerProfile(page.foundRoom).name}的骰桌</p>}
    </Dialog>}
  </AppShell>;
}

