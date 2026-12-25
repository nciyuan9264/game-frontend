import { useState } from 'react';


import { StandardGameRoomPageDialogs } from '@/components/GameUI/GameRoomPage';
import { PlayerAvatar } from '../../components/AppShell';

import type { OnitamaSession } from '../../hooks/useOnitamaSession';

import { onitamaRoomInviteURL } from '../../model/adapters';
import { playerName, type MatchSnapshot } from '../../model/session';
import type { Visibility } from '../../model/types';
import rootStyles from '../../styles/root.module.less';

import { RoomMobile } from './RoomMobile';


export function Room({
  session,
  data,
  onLeave,
}: {
  session: OnitamaSession;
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


  const inviteURL = onitamaRoomInviteURL(data.roomID);
  const close = () => setPanel(undefined);
  const copy = async (value: string, message: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopyMessage(message);
    } catch {
      setCopyMessage('复制未成功，请稍后重试');
    }
  };
  const roomProps = {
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
    onStart: () => setPanel('start' as const),
    onInvite: () => {
      setCopyMessage('');
      setPanel('invite' as const);
    },
    onSettings: () => {
      setVisibility(data.visibility);
      setPanel('settings' as const);
    },
  };

{
    const renderAvatar = (
      player: { name: string; avatar?: string; ai: boolean },
      size: number,
    ) => <PlayerAvatar name={player.name} avatar={player.avatar}
      ai={player.ai} size={size} />;
    return <><RoomMobile {...roomProps} onLeave={onLeave} /><StandardGameRoomPageDialogs
        panel={panel}
        data={data}
        targetID={target}
        visibility={visibility}
        copyMessage={copyMessage}
        enabled={enabled}
        getPlayerName={id => playerName(id, data.players)}
        renderAvatar={renderAvatar}
        inviteTitle="给对面留一个位置"
        settingsHint="开局后不能修改棋室公开范围。"
        startTitle="迈出这局的第一步？"
        startFacts={[
          { label: '棋盘', value: '5 × 5' },
          { label: '招式', value: '16 取 5' },
          { label: '回合', value: '60 秒' },
        ]}
        startHint="基础版 16 张招式中随机取 5 张，双方各持 2 张，公共牌印记决定先手。擒获宗师或宗师进入对方山门即获胜。"
        themeClassName={rootStyles.root}
        onVisibilityChange={setVisibility}
        onCopyRoomID={() => void copy(data.roomID, '房间号已复制')}
        onCopyInviteURL={() => void copy(inviteURL, '邀请链接已复制')}
        onSaveSettings={() => {
          if (session.submit('room_update_settings', { visibility })) close();
        }}
        onConfirmRemove={() => {
          if (session.submit('match_remove_player', { playerID: target })) close();
        }}
        onConfirmStart={() => {
          if (session.submit('match_begin')) close();
        }}
        onClose={close}
      /></>;
  }
}
