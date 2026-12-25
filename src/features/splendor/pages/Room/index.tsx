import { useState } from 'react';
import { Clock, ShieldCheck, Sparkles } from 'lucide-react';

import { StandardGameRoomPage, StandardGameRoomPageDialogs } from '@/components/GameUI/GameRoomPage';


import { PlayerAvatar } from '../../components/AppShell';

import type { SplendorSession } from '../../hooks/useSplendorSession';
import { playerName, type MatchSnapshot } from '../../model/session';
import { splendorRoomInviteURL } from '../../model/adapters';
import type { Visibility } from '../../model/types';


export function Room({ session, data, onLeave }: {
  session: SplendorSession;
  data: MatchSnapshot;
  onLeave: () => void;
}) {

  const [panel, setPanel] = useState<'invite' | 'settings' | 'remove' | 'start'>();
  const [target, setTarget] = useState('');
  const [visibility, setVisibility] = useState<Visibility>(data.visibility);
  const [copyMessage, setCopyMessage] = useState('');
  const enabled = session.connection.status === 'connected' && !session.pending;

  const players = Object.entries(data.players);




  const inviteURL = splendorRoomInviteURL(data.roomID);
  const copy = async (value: string, message: string) => {
    try { await navigator.clipboard.writeText(value); setCopyMessage(message); }
    catch { setCopyMessage('复制未成功，请稍后重试'); }
  };
  const close = () => setPanel(undefined);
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
    return <><StandardGameRoomPage gameType="splendor"
        data={data}
        minPlayers={2}
        enabled={enabled}
        pending={!!session.pending}
        getPlayerName={getPlayerName}
        getPlayerRole={(playerID, player) => playerID === data.ownerID
          ? '展会主人'
          : player.ai ? 'AI 收藏家' : '受邀收藏家'}
        renderAvatar={renderMobileAvatar}
        copy={{ facts: [
            { icon: <Sparkles />, label: '宝石池', value: '5 色 + 黄金' },
            { icon: <Clock />, label: '回合时限', value: '60 秒' },
            { icon: <ShieldCheck />, label: '终局', value: '15 声望' },
          ], summary: [
            { label: '玩法', value: '经典对局' },
            { label: '已入座', value: `${players.length} / ${data.maxPlayers} 人` },
          ] }}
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
        inviteTitle="邀请收藏家入席"
        settingsHint="开局后不能修改房间设置。"
        startTitle="让珠宝展正式揭幕？"
        startFacts={[
          { icon: <Sparkles />, label: '宝石池', value: '5 色 + 黄金' },
          { icon: <Clock />, label: '回合时限', value: '60 秒' },
          { icon: <ShieldCheck />, label: '终局', value: '15 声望' },
        ]}
        startHint="每回合选择拿宝石、购买发展卡或预留卡牌。任一玩家达到 15 声望后进入最后一轮。"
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
