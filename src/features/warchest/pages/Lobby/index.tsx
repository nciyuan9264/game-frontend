



import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Clock3, Flag, Users } from 'lucide-react';

import { GameMobileCreateRoomDialog, GameMobileShareDialog } from '@/components/GameUI/GamePublicMobile';
import { GameLobbyPage } from '@/components/GameUI/GamePublicPages';
import { GameRoomCard } from '@/components/GameUI/GameRoomCard';
import { getProfile } from '@/features/game-core/api/auth';
import { useClipboardCopy } from '@/features/game-core/hooks/useClipboardCopy';
import { useGameStats } from '@/features/game-core/hooks/useGameStats';
import { useLatestAsyncAction } from '@/features/game-core/hooks/useLatestAsyncAction';

import { roomOwnerProfile } from '@/features/game-core/model/room';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { createWarChestRoom, lookupWarChestRoom } from '../../api/room';
import { WARCHEST_PUBLIC_URL, roomEntry } from '../../adapters';
import { useWarChestLobby } from '../../hooks/useWarChestLobby';
import type { LobbyFilter, Visibility, WarChestRoom } from '../../types';
import { HERO, Eyebrow, Modal } from '../../visuals';
import {
  Shell,
  Loading,
  Notice,
  PlayerAvatar,
} from '../../components/Shell';


interface Draft {
  visibility: Visibility;
}

const defaultDraft: Draft = { visibility: 'public' };
const filters: Array<{ value: LobbyFilter; label: string }> = [
  { value: 'all', label: '全部房间' },
  { value: 'joinable', label: '可加入' },
  { value: 'playing', label: '对局中' },
];





export default function Lobby() {

  const navigate = useNavigate();
  const lobby = useWarChestLobby();
  const profile = useAsyncResource(getProfile);
  const stats = useGameStats('warchest');
  const action = useLatestAsyncAction();
  const shareClipboard = useClipboardCopy();
  const [panel, setPanel] = useState<'create' | 'join' | 'share'>();
  const [draft, setDraft] = useState<Draft>(defaultDraft);
  const [code, setCode] = useState('');
  const [foundRoom, setFoundRoom] = useState<WarChestRoom>();
  const userID = profile.data?.id ?? '';

  const enter = (room: WarChestRoom) => {
    if (roomEntry(room, { userID }).allowed) {
      navigate(`/game/warchest/match?roomID=${encodeURIComponent(room.roomID)}`);
    }
  };
  const create = async () => {
    try {
      const room = await action.run(signal =>
        createWarChestRoom(draft.visibility, signal));
      navigate(`/game/warchest/match?roomID=${encodeURIComponent(room.roomID)}`);
    } catch { /* Shared action owns the error. */ }
  };
  const find = async () => {
    if (!code.trim()) return;
    setFoundRoom(undefined);
    setPanel('join');
    try {
      setFoundRoom(await action.run(signal =>
        lookupWarChestRoom(code.trim(), signal)));
    } catch { /* Shared action owns the error. */ }
  };
  const close = () => {
    if (action.pending) return;
    setPanel(undefined);
    setFoundRoom(undefined);
    shareClipboard.reset();
    action.reset();
  };
  const initialLoading = !lobby.hasLoaded && !lobby.error
    || profile.loading && !profile.data;
  const renderMobileRoom = (room: WarChestRoom) => {
    const entry = roomEntry(room, { userID });
    const ownerProfile = roomOwnerProfile(room);
    return <GameRoomCard key={room.roomID}
      roomID={room.roomID}
      ownerName={ownerProfile.name}
      ownerAvatar={<PlayerAvatar name={ownerProfile.name}
        avatar={ownerProfile.avatar} size={32} />}
      playerCount={room.roomPlayer.length}
      maxPlayers={room.maxPlayers}
      status={room.status === 'match' ? '等待加入' : '对局中'}
      progress={{
        current: room.progressCurrent ?? 0,
        total: room.progressTotal ?? 0,
        label: '控制进度',
        description: `已控制 ${room.progressCurrent ?? 0} / ${room.progressTotal ?? 0} 处`,
      }}
      privateRoom={room.visibility === 'private'}
      actionLabel={entry.label}
      actionDisabled={!entry.allowed}
      onEnter={() => enter(room)}
    />;
  };


{
    return <Shell title="游戏大厅" profile={profile.data}>
      <>{initialLoading
        ? <Loading text="正在同步战场与在线指挥官。" />
        : <GameLobbyPage heroDecoration={<> <div className="hero-seal"><span>WAR CHEST</span><Flag size={24} /><small>静 默 行 军</small></div><span className="hero-caption">A QUIET MIND. A DECISIVE MOVE.</span> </>}
          eyebrow="THE ART OF COMMAND"
          title={<>方寸之间，<br />运筹千军。</>}
          description="从一枚指令，到一场胜局。让每一次调遣，都成为你的远见。"
          media={<img src={HERO} alt="墨绿色山地与城堡前的骑兵，前景为金属兵种币" />}
          caption="A QUIET MIND. A DECISIVE MOVE."
          facts={[
            { icon: <Users />, value: '2', label: '位指挥官' },
            { icon: <Clock3 />, value: '90', label: '秒行动' },
            { icon: <Flag />, value: '6', label: '据点即胜' },
          ]}
          browserEyebrow="CHOOSE YOUR BATTLEFIELD"
          browserTitle="为下一场交锋，入席。"
          roomCount={`${lobby.rooms.length} 个可见房间`}
          filters={filters}
          filter={lobby.filter}
          onFilterChange={lobby.setFilter}
          query={lobby.query}
          onQueryChange={lobby.setQuery}
          rooms={lobby.filteredRooms}
          renderRoom={renderMobileRoom}
          onCreate={() => {
            setDraft(defaultDraft);
            action.reset();
            setPanel('create');
          }}
          onShare={() => {
            shareClipboard.reset();
            setPanel('share');
          }}
          joinCode={code}
          onJoinCodeChange={value => {
            setCode(value);
            setFoundRoom(undefined);
            action.reset();
          }}
          onJoin={() => void find()}
          joinDescription="输入完整房间号，找到朋友的战场。"
          error={lobby.error && <Notice error>{lobby.error}
            <button className="text-button" type="button"
              onClick={lobby.refresh}>重试</button>
          </Notice>} desktopAside={<><section className="commander-card">
        <div className="commander-top"><PlayerAvatar
          name={profile.data?.name || '指挥官'} avatar={profile.data?.avatar} size={44} /><div><small>你的指挥官手册</small>
          <h3>{profile.data?.name || '指挥官'}</h3></div></div>
        <div className="commander-stats"><div><b>{stats.data?.totalGames ?? '—'}</b><span>完成对局</span></div>
          <div><b>{stats.data?.wins ?? '—'}</b><span>胜局</span></div>
          <div><b>{stats.data ? `${Math.round(stats.data.winRate * 100)}%` : '—'}</b><span>胜率</span></div></div>
        <Link to="/game/warchest/me">查看我的战绩 <ArrowRight size={16} /></Link></section><Link className="learning-card" to="/game/warchest/guide"><div>
          <Eyebrow>THE FIRST MOVE</Eyebrow><h3>先懂调遣，再定胜局。</h3>
          <p>读懂你的第一场交锋。</p><span>查看玩法 <ArrowRight size={15} /></span></div>
          <BookOpen size={51} strokeWidth={0.9} /></Link></>} />}</>
      {panel === 'create' && <GameMobileCreateRoomDialog
        title="为下一场交锋，升起战旗。"
        eyebrow="CREATE A ROOM"
        description="选择其他指挥官如何找到这片战场。"
        visibility={draft.visibility}
        onVisibilityChange={visibility =>
          setDraft(current => ({ ...current, visibility }))}
        facts={<dl><div><dt>对局模式</dt><dd>双人完整基础版</dd></div>
          <div><dt>行动时限</dt><dd>固定 90 秒</dd></div></dl>}
        hint="进入房间后选择推荐、随机或官方轮抽编成。"
        error={action.error && <Notice error>{action.error}</Notice>}
        pending={action.pending}
        disabled={!profile.data}
        themeClassName="warchest-root"
        onClose={close} onSubmit={() => void create()} />}
      {panel === 'share' && <GameMobileShareDialog gameName="War Chest"
        url={WARCHEST_PUBLIC_URL} color="#263b30" background="#f1ead8"
        themeClassName="warchest-root" onClose={close} />}
      {panel === 'join' && <Modal title="朋友为你留了席位？"
        eyebrow="JOIN A ROOM" onClose={close}
        footer={<button className="button primary" type="button"
          disabled={action.pending || !code.trim()}
          onClick={() => foundRoom ? enter(foundRoom) : void find()}>
          {foundRoom ? roomEntry(foundRoom, { userID }).label : '查找房间'}
          <ArrowRight size={17} />
        </button>}>
        {action.error && <Notice error>{action.error}</Notice>}
        {foundRoom && renderMobileRoom(foundRoom)}
      </Modal>}
    </Shell>;
  }
}
