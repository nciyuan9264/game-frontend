import { useState } from 'react';
import { Clock3, Heart, Users } from 'lucide-react';

import { StandardGameRoomPage, StandardGameRoomPageDialogs } from '@/components/GameUI/GameRoomPage';


import { loveLetterRoomInviteURL } from '../../model/adapters';
import { playerName, type MatchSnapshot } from '../../model/session';
import type { LoveLetterSession } from '../../hooks/useLoveLetterSession';
import type { Visibility } from '../../model/types';
import { PlayerAvatar } from '../../components/AppShell';
import { Seal } from '../../components/Card';

import { goalFor } from '../../model/roles';

type Panel = 'settings' | 'invite' | 'remove' | 'start' | undefined;

export function Room({
  session,
  data,
  onLeave,
}: {
  session: LoveLetterSession;
  data: MatchSnapshot;
  onLeave: () => void;
}) {

  const [panel, setPanel] = useState<Panel>();
  const [target, setTarget] = useState('');
  const [visibility, setVisibility] = useState<Visibility>(data.visibility);
  const [copyMessage, setCopyMessage] = useState('');
  const enabled = session.connection.status === 'connected' && !session.pending;

  const players = Object.entries(data.players);


  const goal = goalFor(players.length);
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
    return <><StandardGameRoomPage gameType="loveletter"
        data={data}
        minPlayers={2}
        enabled={enabled}
        pending={!!session.pending}
        getPlayerName={getPlayerName}
        getPlayerRole={(id, player) => id === data.ownerID
          ? '房主'
          : player.ai ? '公平 AI' : '执笔人'}
        renderAvatar={renderMobileAvatar}
        copy={{ facts: [
            { icon: <Users />, label: '人数', value: '2–6 人' },
            { icon: <Heart />, label: '好感目标', value: `${goal} 枚` },
            { icon: <Clock3 />, label: '阶段时限', value: '60 秒' },
          ], summary: [
            { label: '人数', value: '2–6 人' },
            { label: '本场目标', value: `${goal} 枚好感` },
            { label: '牌组', value: '21 张 · 十角色' },
          ] }}
        media={<Seal />}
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
        inviteTitle="给朋友，留一封密信。"
        settingsHint="实际开局人数决定好感目标，开局后不能修改公开范围。"
        startTitle="让第一封信出发？"
        startFacts={[
          { icon: <Users />, label: '本场人数', value: `${players.length} 人` },
          { icon: <Heart />, label: '好感目标', value: `${goal} 枚` },
          { icon: <Clock3 />, label: '阶段时限', value: '60 秒' },
        ]}
        startHint="确认后由服务端随机首轮先手并完成洗牌。"
        themeClassName="loveletter-root"
        onVisibilityChange={setVisibility}
        onCopyRoomID={() => void copy(data.roomID, '房间号已复制')}
        onCopyInviteURL={() => void copy(
          loveLetterRoomInviteURL(data.roomID),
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
