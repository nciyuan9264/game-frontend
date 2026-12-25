import { useState } from 'react';
import { Clock3, Users } from 'lucide-react';

import { StandardGameRoomPage, StandardGameRoomPageDialogs } from '@/components/GameUI/GameRoomPage';


import { cantStopRoomInviteURL } from '../../model/adapters';
import { playerName, type MatchSnapshot } from '../../model/session';
import type { CantStopSession } from '../../hooks/useCantStopSession';
import type { Visibility } from '../../model/types';
import { Bull, PlayerAvatar } from '../../components/AppShell';



type Panel = 'settings' | 'invite' | 'remove' | 'start' | undefined;

export function Room({
  session,
  data,
  onLeave,
}: {
  session: CantStopSession;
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
    return <><StandardGameRoomPage gameType="cantstop"
        data={data}
        minPlayers={2}
        enabled={enabled}
        pending={!!session.pending}
        getPlayerName={getPlayerName}
        getPlayerRole={(id, player) => id === data.ownerID
          ? '房主'
          : player.ai ? '公平 AI' : '山路玩家'}
        renderAvatar={renderMobileAvatar}
        copy={{ facts: [
            { icon: <Users />, label: '人数', value: '2–4 人' },
            { icon: <Bull />, label: '获胜目标', value: '3 条路线' },
            { icon: <Clock3 />, label: '阶段时限', value: '60 秒' },
          ], summary: [
            { label: '规则', value: '三列登顶' },
            { label: '路线', value: '2–12 · 11 条' },
            { label: '已入座', value: `${players.length} / 4 人` },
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
        settingsHint="经典规则、4 个席位和 60 秒时限固定。"
        startTitle="现在开始攀登？"
        startFacts={[
          { icon: <Users />, label: '本场人数', value: `${players.length} 人` },
          { icon: <Bull />, label: '获胜目标', value: '3 条路线' },
          { icon: <Clock3 />, label: '阶段时限', value: '60 秒' },
        ]}
        startHint="确认后由服务端决定先手并同步第一回合。"
        themeClassName="cantstop-root"
        onVisibilityChange={setVisibility}
        onCopyRoomID={() => void copy(data.roomID, '房间号已复制')}
        onCopyInviteURL={() => void copy(
          cantStopRoomInviteURL(data.roomID),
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
