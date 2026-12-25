import { useState } from 'react';
import { Clock3, Coins, Gavel, ShieldCheck, Users } from 'lucide-react';

import { StandardGameRoomPage, StandardGameRoomPageDialogs } from '@/components/GameUI/GameRoomPage';



import { forSaleRoomInviteURL } from '../model/adapters';
import { playerName, type MatchSnapshot } from '../model/session';
import {
  roundsFor,
  startingCoins,
  type Visibility,
} from '../model/types';
import type { ForSaleSession } from '../hooks/useForSaleSession';
import { PlayerAvatar } from '../components/GamePieces';

type Panel = 'settings' | 'invite' | 'remove' | 'start' | undefined;

export const Room = ({
  session,
  data,
  onLeave,
}: {
  session: ForSaleSession;
  data: MatchSnapshot;
  onLeave: () => void;
}) => {

  const [panel, setPanel] = useState<Panel>();
  const [target, setTarget] = useState('');
  const [visibility, setVisibility] = useState<Visibility>(data.visibility);
  const [copyMessage, setCopyMessage] = useState('');
  const enabled = session.connection.status === 'connected' && !session.pending;

  const players = Object.entries(data.players);



  const count = Math.max(3, players.length);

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
    return <><StandardGameRoomPage gameType="forsale"
        data={data}
        minPlayers={3}
        enabled={enabled}
        pending={!!session.pending}
        getPlayerName={getPlayerName}
        getPlayerRole={(id, player) => id === data.ownerID
          ? '房主'
          : player.ai ? '公平 AI' : '买家'}
        renderAvatar={renderMobileAvatar}
        copy={{ facts: [
            { icon: <Coins />, label: '起始金币', value: `${startingCoins(count)} 枚` },
            { icon: <Clock3 />, label: '阶段轮数', value: `${roundsFor(count)} + ${roundsFor(count)}` },
            { icon: <ShieldCheck />, label: '操作时限', value: '60 秒' },
          ], summary: [
            { label: '玩法', value: '经典拍卖' },
            { label: '房间范围', value: data.visibility === 'private'
              ? '私密多人房间' : '公开多人房间' },
            { label: '起始金币', value: `${startingCoins(count)} 枚` },
            { label: '已入座', value: `${players.length} / 6 人` },
          ], waitingTitle: players.length < 3
            ? '再来几位，就能开拍。'
            : '等待所有真人准备。' }}
        media={<Gavel size={92} />}
        classNames={{
          table: 'fs-room-table',
          seatGrid: 'fs-seat-grid',
          seat: 'fs-seat',
        }}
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
        inviteTitle="给朋友，留一个好位置。"
        settingsHint="人数、规则和时限固定，开局后不能修改公开范围。"
        startTitle="合伙人齐了，开场吧。"
        startFacts={[
          { icon: <Users />, label: '本场人数', value: `${players.length} 人` },
          { icon: <Coins />, label: '起始金币', value: `${startingCoins(players.length)} 枚` },
          { icon: <Clock3 />, label: '操作时限', value: '60 秒' },
        ]}
        startHint="确认后由服务端洗牌并随机决定首位买家。"
        themeClassName="forsale-root"
        onVisibilityChange={setVisibility}
        onCopyRoomID={() => void copy(data.roomID, '房间号已复制')}
        onCopyInviteURL={() => void copy(
          forSaleRoomInviteURL(data.roomID),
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
};
