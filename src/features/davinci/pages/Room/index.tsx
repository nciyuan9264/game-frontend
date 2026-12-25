import { useState } from 'react';
import { KeyRound, ListOrdered, ShieldCheck, Timer } from 'lucide-react';

import { StandardGameRoomPage, StandardGameRoomPageDialogs } from '@/components/GameUI/GameRoomPage';


import { PlayerAvatar } from '../../components/AppShell';
import type { DavinciSession } from '../../hooks/useDavinciSession';
import { davinciRoomInviteURL } from '../../model/adapters';
import { playerName, type MatchSnapshot } from '../../model/session';
import type { Visibility } from '../../model/types';
import rootStyles from '../../styles/root.module.less';
import { type RoomProps } from './parts';
import styles from './index.module.less';

export function Room({
  session,
  data,
  onLeave,
}: {
  session: DavinciSession;
  data: MatchSnapshot;
  onLeave: () => void;
}) {

  const [panel, setPanel] = useState<
    'invite' | 'settings' | 'remove' | 'start'
  >();
  const [target, setTarget] = useState('');
  const [visibility, setVisibility] = useState<Visibility>(data.visibility);
  const [copyMessage, setCopyMessage] = useState('');
  const enabled = session.connection.status === 'connected' && !session.pending;

  const players = Object.entries(data.players);
  const inviteURL = davinciRoomInviteURL(data.roomID);
  const close = () => setPanel(undefined);
  const copy = async (value: string, message: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopyMessage(message);
    } catch {
      setCopyMessage('复制未成功，请稍后重试');
    }
  };
  const roomProps: RoomProps = {
    data,
    enabled,
    pending: !!session.pending,
    onAddAI: (seatIndex?: number) => {
      session.submit(
        'match_add_ai',
        typeof seatIndex === 'number' ? { seatIndex } : {},
      );
    },
    onRemove: (playerID: string) => {
      setTarget(playerID);
      setPanel('remove');
    },
    onReady: () => {
      session.submit('match_ready', {
        ready: !data.players[data.playerID]?.ready,
      });
    },
    onStart: () => setPanel('start'),
    onInvite: () => {
      setCopyMessage('');
      setPanel('invite');
    },
  };
  const getPlayerName = (playerID: string) =>
    playerName(playerID, data.players);
  const renderMobileAvatar = (
    player: {
      name: string;
      avatar?: string;
      ai: boolean;
    },
    size: number,
  ) => <PlayerAvatar name={player.name} avatar={player.avatar}
    ai={player.ai} size={size} />;
  const saveSettings = () => {
    if (session.submit('room_update_settings', { visibility })) close();
  };
  const confirmRemove = () => {
    if (session.submit('match_remove_player', { playerID: target })) close();
  };
  const confirmStart = () => {
    if (session.submit('match_begin')) close();
  };


{
    return <><StandardGameRoomPage gameType="davinci"
        data={data}
        enabled={enabled}
        pending={!!session.pending}
        getPlayerName={getPlayerName}
        getPlayerRole={(playerID, player) => playerID === data.ownerID
          ? '房主'
          : player.ai ? 'AI 对手' : '挑战者'}
        renderAvatar={renderMobileAvatar}
        copy={{ facts: [
            { icon: <ListOrdered />, label: '初始牌', value: '5 张' },
            { icon: <Timer />, label: '阶段', value: '20–60 秒' },
            { icon: <ShieldCheck />, label: '规则', value: '服务端验证' },
          ], summary: [
            { label: '玩法', value: '经典解码' },
            { label: '已入座', value: `${players.length} / 2 人` },
          ] }}
        media={<div className={styles.cipherPattern} aria-hidden="true" />}
        onLeave={onLeave}
        onSettings={() => {
          setVisibility(data.visibility);
          setPanel('settings');
        }}
        onInvite={roomProps.onInvite}
        onAddAI={roomProps.onAddAI}
        onRemove={roomProps.onRemove}
        onReady={roomProps.onReady}
        onStart={roomProps.onStart}
      /><StandardGameRoomPageDialogs
        panel={panel}
        data={data}
        targetID={target}
        visibility={visibility}
        copyMessage={copyMessage}
        enabled={enabled}
        getPlayerName={getPlayerName}
        renderAvatar={renderMobileAvatar}
        inviteTitle="给朋友留一个密码席位"
        settingsHint={visibility === 'private'
          ? '私密房间不会向其他玩家公开展示。'
          : '公开房间可以从大厅、房间号或邀请链接加入。'}
        startTitle="开始这场密码对决？"
        startFacts={[
          { icon: <KeyRound />, label: '手牌', value: '5 张' },
          { icon: <Timer />, label: '阶段', value: '20–60 秒' },
          { icon: <ShieldCheck />, label: '人数', value: '固定 2 人' },
        ]}
        startHint="开局后每位玩家获得 5 张密码牌。先揭开对手全部牌的一方获胜。"
        themeClassName={rootStyles.root}
        onVisibilityChange={setVisibility}
        onCopyRoomID={() => void copy(data.roomID, '房间号已复制')}
        onCopyInviteURL={() => void copy(inviteURL, '邀请链接已复制')}
        onSaveSettings={saveSettings}
        onConfirmRemove={confirmRemove}
        onConfirmStart={confirmStart}
        onClose={close}
      /></>;
  }
}
