import { useState } from 'react';
import { Clock3, Users } from 'lucide-react';

import { StandardGameRoomPage, StandardGameRoomPageDialogs } from '@/components/GameUI/GameRoomPage';


import { sixNimmtRoomInviteURL } from '../../model/adapters';
import { playerName, type MatchSnapshot } from '../../model/session';
import type { SixNimmtSession } from '../../hooks/useSixNimmtSession';
import type { Visibility } from '../../model/types';
import { Bull, PlayerAvatar } from '../../components/AppShell';



type Panel = 'settings' | 'invite' | 'remove' | 'start' | undefined;

export function Room({
  session,
  data,
  onLeave,
}: {
  session: SixNimmtSession;
  data: MatchSnapshot;
  onLeave: () => void;
}) {

  const [panel, setPanel] = useState<Panel>();
  const [target, setTarget] = useState('');
  const [visibility, setVisibility] = useState<Visibility>(data.visibility);
  const [copyMessage, setCopyMessage] = useState('');
  const enabled = session.connection.status === 'connected' && !session.pending;

  const players = Object.entries(data.players);


  const close = () => setPanel(undefined);
  const copy = async (value: string, message: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopyMessage(message);
    } catch {
      setCopyMessage('复制未成功，请选中房间号手动复制');
    }
  };
  const getPlayerName = (playerID: string) =>
    playerName(playerID, data.players);
  const renderMobileAvatar = (
    player: { name: string; avatar?: string; ai: boolean },
    size: number,
  ) => <PlayerAvatar name={player.name} avatar={player.avatar}
    ai={player.ai} size={size} />;


{
    return <><StandardGameRoomPage gameType="sixnimmt"
        data={data}
        minPlayers={2}
        denseSeats
        enabled={enabled}
        pending={!!session.pending}
        getPlayerName={getPlayerName}
        getPlayerRole={(id, player) => id === data.ownerID
          ? '房主'
          : player.ai ? '公平 AI' : '牧场玩家'}
        renderAvatar={renderMobileAvatar}
        copy={{ facts: [
            { icon: <Users />, label: '人数', value: '2–10 人' },
            { icon: <Bull />, label: '终局阈值', value: '66 牛头' },
            { icon: <Clock3 />, label: '阶段时限', value: '60 秒' },
          ], summary: [
            { label: '规则', value: '经典 66 分制' },
            { label: '牌组', value: '1–104 · 每人 10 张' },
            { label: '已入座', value: `${players.length} / 10 人` },
          ] }}
        media={<Bull size={92} />}
        onLeave={onLeave}
        onSettings={() => {
          setVisibility(data.visibility);
          setPanel('settings');
        }}
        onInvite={() => {
          setCopyMessage('');
          setPanel('invite');
        }}
        onAddAI={seatIndex => session.submit(
          'match_add_ai',
          typeof seatIndex === 'number' ? { seatIndex } : {},
        )}
        onRemove={playerID => {
          setTarget(playerID);
          setPanel('remove');
        }}
        onReady={() => session.submit('match_ready', {
          ready: !data.players[data.playerID]?.ready,
        })}
        onStart={() => setPanel('start')}
      /><StandardGameRoomPageDialogs
        panel={panel}
        data={data}
        targetID={target}
        visibility={visibility}
        copyMessage={copyMessage}
        enabled={enabled}
        getPlayerName={getPlayerName}
        renderAvatar={renderMobileAvatar}
        inviteTitle="给朋友，留一张牌桌。"
        settingsHint="经典规则、10 个席位和 60 秒时限固定。"
        startTitle="现在开始发牌？"
        startFacts={[
          { icon: <Users />, label: '本场人数', value: `${players.length} 人` },
          { icon: <Bull />, label: '终局阈值', value: '66 牛头' },
          { icon: <Clock3 />, label: '阶段时限', value: '60 秒' },
        ]}
        startHint="确认后由服务端洗牌，每人获得 10 张唯一数字牌。"
        themeClassName="sixnimmt-root"
        onVisibilityChange={setVisibility}
        onCopyRoomID={() => void copy(data.roomID, '房间号已复制')}
        onCopyInviteURL={() => void copy(
          sixNimmtRoomInviteURL(data.roomID),
          '邀请链接已复制',
        )}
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
