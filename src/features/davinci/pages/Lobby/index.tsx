



import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Hash, KeyRound, ShieldCheck, UserRound } from 'lucide-react';

import { GameMobileCreateRoomDialog, GameMobileShareDialog } from '@/components/GameUI/GamePublicMobile';
import { GameLobbyPage } from '@/components/GameUI/GamePublicPages';
import { GameRoomCard } from '@/components/GameUI/GameRoomCard';
import { getProfile } from '@/features/game-core/api/auth';
import { getMyStats } from '@/features/game-core/api/history';

import { roomOwnerProfile } from '@/features/game-core/model/room';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useLatestAsyncAction } from '@/features/game-core/hooks/useLatestAsyncAction';

import { ActionButton } from '@/components/GameUI/ActionButton';

import { Feedback } from '@/components/GameUI/Panel';

import hero from '../../assets/hero.jpg';
import { createDavinciRoom } from '../../api/room';
import { AppShell, PlayerAvatar } from '../../components/AppShell';
import { DavinciLoading } from '../../components/LoadingState';
import { useDavinciLobby } from '../../hooks/useDavinciLobby';
import { DAVINCI_PUBLIC_URL, roomEntry } from '../../model/adapters';
import type { DavinciRoom, LobbyFilter, Visibility } from '../../model/types';
import rootStyles from '../../styles/root.module.less';
import styles from './index.module.less';

const loadStats = () => getMyStats('davinci');

const roomFilters: Array<{ value: LobbyFilter; label: string }> = [
  { value: 'all', label: '全部' },
  { value: 'joinable', label: '可加入' },
  { value: 'playing', label: '对局中' },
];



export default function Lobby() {

  const navigate = useNavigate();
  const lobby = useDavinciLobby();
  const profile = useAsyncResource(getProfile);
  const stats = useAsyncResource(loadStats);
  const [shareOpen, setShareOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [visibility, setVisibility] = useState<Visibility>('public');

  const [code, setCode] = useState('');
  const createAction = useLatestAsyncAction();
  const { pending, error: createError } = createAction;
  const userID = profile.data?.id ?? '';
  const identity = { userID };

  const enter = (room: DavinciRoom) => {
    if (roomEntry(room, identity).allowed) {
      navigate(`/game/davinci/match?roomID=${encodeURIComponent(room.roomID)}`);
    }
  };
  const create = async (nextVisibility: Visibility) => {
    try {
      const room = await createAction.run(signal =>
        createDavinciRoom(nextVisibility, signal));
      navigate(`/game/davinci/match?roomID=${encodeURIComponent(room.roomID)}`);
    } catch { /* Error state is owned by the shared action hook. */ }
  };
  const joinByCode = () => {
    const roomID = code.trim();
    if (!roomID) return;
    navigate(`/game/davinci/match?roomID=${encodeURIComponent(roomID)}`);
  };
  const initialLoading = !lobby.hasLoaded && !lobby.error || profile.loading && !profile.data;


{
    return <AppShell title="游戏大厅" profile={profile.data}>
      {initialLoading
        ? <DavinciLoading description="正在同步密码桌与在线玩家" />
        : <GameLobbyPage heroDecoration={<> <span className={styles.heroCaption}>OBSERVE · DEDUCE · REVEAL</span> </>}
          eyebrow="THE CIPHER TABLE"
          title="达芬奇密码"
          description="隐藏你的序列，观察每一次试探，在对手破解之前揭开他的密码。"
          media={<img src={hero} alt="黑白密码牌桌面" />}
          caption="OBSERVE · DEDUCE · REVEAL"
          facts={[
            { icon: <UserRound />, value: '2', label: '位玩家' },
            { icon: <Hash />, value: '0–11', label: '数字升序' },
            { icon: <KeyRound />, value: 'JOKER', label: '万能未知牌' },
          ]}
          browserEyebrow="OPEN TABLES"
          browserTitle="选择一张密码桌"
          roomCount={`${lobby.rooms.length} 个可见房间`}
          filters={roomFilters}
          filter={lobby.filter}
          onFilterChange={lobby.setFilter}
          query={lobby.query}
          onQueryChange={lobby.setQuery}
          rooms={lobby.filteredRooms}
          renderRoom={room => {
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
                label: '密码牌进度',
                description: `${room.progressCurrent ?? 0} / ${room.progressTotal ?? 0} 张密码牌`,
              }}
              privateRoom={room.visibility === 'private'}
              actionLabel={entry.label}
              actionDisabled={!entry.allowed}
              onEnter={() => enter(room)}
            />;
          }}
          onCreate={() => {
            setVisibility('public');
            createAction.reset();
            setCreateOpen(true);
          }}
          onShare={() => setShareOpen(true)}
          joinCode={code}
          onJoinCodeChange={setCode}
          onJoin={joinByCode}
          error={lobby.error && <Feedback error>{lobby.error}
            <ActionButton onClick={lobby.refresh}>重试</ActionButton>
          </Feedback>} desktopAside={<><section className={styles.identity}><PlayerAvatar name={profile.data?.name ?? '玩家'} avatar={profile.data?.avatar} size={54} />
          <div><small>当前身份</small><h3>{profile.data?.name || '玩家资料暂不可用'}</h3><span>已验证登录</span></div></section><section className={styles.stats}><header><span>我的战绩</span><ShieldCheck size={16} /></header>
          <div><span><b>{stats.data?.totalGames ?? '—'}</b><small>对局</small></span><span><b>{stats.data ? `${Math.round(stats.data.winRate * 100)}%` : '—'}</b><small>胜率</small></span></div></section><section className={styles.tip}><small>推理提示</small><h3>颜色与顺序同样重要。</h3><p>数字从小到大排列；相同数字中，黑牌排在白牌之前。</p></section></>} createDisabled={!profile.data} />}
      {createOpen && <GameMobileCreateRoomDialog
        description="选择其他玩家如何找到这张密码桌。"
        visibility={visibility} onVisibilityChange={setVisibility}
        hint="固定双人规则，身份、牌序与全部操作由服务端验证。"
        error={createError && <Feedback error>{createError}</Feedback>}
        pending={pending} disabled={!profile.data}
        themeClassName={rootStyles.root}
        onClose={() => { if (!pending) setCreateOpen(false); }}
        onSubmit={() => void create(visibility)} />}
      {shareOpen && <GameMobileShareDialog gameName="DaVinci Code"
        url={DAVINCI_PUBLIC_URL} color="#20231f" background="#eee8d8"
        themeClassName={rootStyles.root}
        onClose={() => setShareOpen(false)} />}
    </AppShell>;
  }
}
