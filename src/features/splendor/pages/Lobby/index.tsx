import { GemIcon } from '../../components/Artwork';


import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Clock3, Crown, Sparkles, Users } from 'lucide-react';

import { GameMobileCreateRoomDialog, GameMobileShareDialog } from '@/components/GameUI/GamePublicMobile';
import { GameLobbyPage } from '@/components/GameUI/GamePublicPages';
import { GameRoomCard } from '@/components/GameUI/GameRoomCard';
import { getProfile } from '@/features/game-core/api/auth';
import { getMyStats } from '@/features/game-core/api/history';
import { useClipboardCopy } from '@/features/game-core/hooks/useClipboardCopy';
import { roomOwnerProfile } from '@/features/game-core/model/room';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useLatestAsyncAction } from '@/features/game-core/hooks/useLatestAsyncAction';

import { ActionButton } from '@/components/GameUI/ActionButton';
import { Feedback } from '@/components/GameUI/Panel';

import hero from '../../assets/hero.webp';
import { createSplendorRoom, lookupSplendorRoom } from '../../api/room';
import { AppShell, PlayerAvatar } from '../../components/AppShell';

import { Dialog } from '../../components/Dialog';
import { SplendorLoading } from '../../components/LoadingState';
import { useSplendorLobby } from '../../hooks/useSplendorLobby';
import { SPLENDOR_PUBLIC_URL, roomEntry } from '../../model/adapters';
import type { LobbyFilter, SplendorRoom, Visibility } from '../../model/types';
import rootStyles from '../../styles/root.module.less';
import styles from './index.module.less';

const loadStats = () => getMyStats('splendor');
const roomFilters: Array<{ value: LobbyFilter; label: string }> = [
  { value: 'all', label: '全部房间' },
  { value: 'joinable', label: '可加入' },
  { value: 'playing', label: '对局中' },
];





export default function Lobby() {

  const navigate = useNavigate();
  const lobby = useSplendorLobby();
  const profile = useAsyncResource(getProfile);
  const stats = useAsyncResource(loadStats);
  const [panel, setPanel] = useState<'create' | 'join' | 'share'>();
  const shareClipboard = useClipboardCopy();
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [code, setCode] = useState('');
  const [foundRoom, setFoundRoom] = useState<SplendorRoom>();
  const action = useLatestAsyncAction();
  const { error, pending } = action;
  const userID = profile.data?.id ?? '';
  const identity = { userID };

  const enter = (room: SplendorRoom) => {
    if (roomEntry(room, identity).allowed) {
      navigate(`/game/splendor/match?roomID=${encodeURIComponent(room.roomID)}`);
    }
  };
  const create = async () => {
    try {
      const room = await action.run(signal => createSplendorRoom(visibility, signal));
      navigate(`/game/splendor/match?roomID=${encodeURIComponent(room.roomID)}`);
    } catch { /* Error state is owned by the shared action hook. */ }
  };
  const find = async () => {
    if (!code.trim()) return;
    setFoundRoom(undefined);
    setPanel('join');
    try {
      setFoundRoom(await action.run(signal => lookupSplendorRoom(code.trim(), signal)));
    } catch { /* Error state is owned by the shared action hook. */ }
  };
  const close = () => {
    if (pending) return;
    setPanel(undefined);
    setFoundRoom(undefined);
    shareClipboard.reset();
    action.reset();
  };
  const initialLoading = !lobby.hasLoaded && !lobby.error || profile.loading && !profile.data;
  const renderMobileRoom = (room: SplendorRoom) => {
    const entry = roomEntry(room, identity);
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
        label: '声望进度',
        description: `最高声望 ${room.progressCurrent ?? 0} / ${room.progressTotal ?? 0}`,
      }}
      privateRoom={room.visibility === 'private'}
      actionLabel={entry.label}
      actionDisabled={!entry.allowed}
      onEnter={() => enter(room)}
    />;
  };


{
    return <AppShell title="游戏大厅" profile={profile.data}>
      {initialLoading
        ? <SplendorLoading description="正在同步商会与在线收藏家" />
        : <GameLobbyPage heroDecoration={<> <div className={styles.heroStamp}><GemIcon color="Red" size={23} /><span>THE GILDED HOUR<small>暮色宝石商会</small></span></div> </>}
          eyebrow="THE ART OF PROSPERITY"
          title={<>从一颗宝石，<br />到一座商业帝国。</>}
          description="收集宝石，拓展商路，赢得贵族的青睐。"
          media={<img src={hero} alt="暮色下的文艺复兴商港与宝石收藏" />}
          caption="THE GILDED HOUR"
          facts={[
            { icon: <Users />, value: '2–4', label: '位收藏家' },
            { icon: <Clock3 />, value: '60', label: '秒回合' },
            { icon: <Crown />, value: '15', label: '点声望终局' },
          ]}
          browserEyebrow="TAKE YOUR SEAT"
          browserTitle="好的一局，从入座开始。"
          roomCount={`${lobby.rooms.length} 个可见房间`}
          filters={roomFilters}
          filter={lobby.filter}
          onFilterChange={lobby.setFilter}
          query={lobby.query}
          onQueryChange={lobby.setQuery}
          rooms={lobby.filteredRooms}
          renderRoom={renderMobileRoom}
          onCreate={() => {
            setVisibility('public');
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
          joinDescription="输入完整房间号，找到朋友的商会。"
          error={lobby.error && <Feedback error>{lobby.error}
            <ActionButton onClick={lobby.refresh}>重试</ActionButton>
          </Feedback>} desktopAside={<><section className={styles.collector}>
        <div className={styles.collectorHeading}><PlayerAvatar name={profile.data?.name ?? '玩家'} avatar={profile.data?.avatar} size={44} />
          <div><span>欢迎回来，收藏家</span><h3>{profile.data?.name || '玩家'} <Sparkles size={15} /></h3></div></div>
        <div className={styles.stats}><div><b>{stats.data?.totalGames ?? '—'}</b><span>完成对局</span></div>
          <div><b>{stats.data?.wins ?? '—'}</b><span>获胜场次</span></div>
          <div><b>{stats.data ? `${Math.round(stats.data.winRate * 100)}%` : '—'}</b><span>胜率</span></div></div>
        <Link to="/game/splendor/me">我的收藏家档案 <ArrowRight size={16} /></Link></section><Link className={styles.learning} to="/game/splendor/guide"><div><span>THE FIRST GEM</span><h3>先积累，再闪耀。</h3>
          <p>读懂你的第一局。</p><b>开始了解 <ArrowRight size={15} /></b></div><BookOpen size={51} /></Link></>} createDisabled={!profile.data} />}
      {panel === 'create' && <GameMobileCreateRoomDialog
        description="选择谁可以找到这间商会。"
        visibility={visibility} onVisibilityChange={setVisibility}
        hint="经典规则固定，身份与全部操作由服务端验证。"
        facts={<dl><div><dt>席位数量</dt><dd>固定 4 人</dd></div>
          <div><dt>回合时限</dt><dd>固定 60 秒</dd></div></dl>}
        error={error && <Feedback error>{error}</Feedback>}
        pending={pending} disabled={!profile.data}
        themeClassName={rootStyles.root}
        onClose={close} onSubmit={() => void create()} />}
      {panel === 'share' && <GameMobileShareDialog gameName="Splendor"
        url={SPLENDOR_PUBLIC_URL} color="#583b3e" background="#fffaf1"
        themeClassName={rootStyles.root} onClose={close} />}
      {panel === 'join' && <Dialog title="朋友已经留好了席位？"
        eyebrow="AN INVITATION TO THE SALON" onClose={close}
        footer={<ActionButton variant="primary" pending={pending}
          disabled={!code.trim()}
          onClick={() => foundRoom ? enter(foundRoom) : void find()}>
          {foundRoom ? roomEntry(foundRoom, identity).label : '查找房间'}
          <ArrowRight size={17} />
        </ActionButton>}>
        {error && <Feedback error>{error}</Feedback>}
        {foundRoom && renderMobileRoom(foundRoom)}
      </Dialog>}
    </AppShell>;
  }
}
