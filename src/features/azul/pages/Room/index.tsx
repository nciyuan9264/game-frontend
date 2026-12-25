
import { Clock3, Layers3, Users } from 'lucide-react';

import { StandardGameRoomPage, StandardGameRoomPageDialogs } from '@/components/GameUI/GameRoomPage';

import { useGameRoomPage } from '@/features/game-core/hooks/useGameRoomPage';
import type { AzulSession } from '../../hooks/useAzulSession';
import { playerName, type MatchSnapshot } from '../../model/session';
import { azulRoomInviteURL } from '../../model/adapters';
import { AzulMark, PlayerAvatar } from '../../components/AppShell';

export function Room({ session, data, onLeave }: { session: AzulSession; data: MatchSnapshot; onLeave: () => void }) {

  const room = useGameRoomPage({ ...data, inviteURL: azulRoomInviteURL(data.roomID) });
  const enabled = session.connection.status === 'connected' && !session.pending;


  const getName = (id: string) => playerName(id, data.players);
  const avatar = (player: { name: string; avatar?: string; ai: boolean }, size: number) => <PlayerAvatar {...player} size={size} />;
  const facts = [{ icon: <Users />, label: '人数', value: '2–4 人' }, { icon: <Layers3 />, label: '墙面', value: '经典彩色' }, { icon: <Clock3 />, label: '每手时限', value: '60 秒' }];
  return <>{<StandardGameRoomPage gameType="azul" data={data} minPlayers={2} enabled={enabled} pending={!!session.pending} getPlayerName={getName} renderAvatar={avatar} media={<AzulMark size={88} />} copy={{ facts, summary: [{ label: '规则', value: '彩色墙面' }, { label: '花砖', value: '五色各 20' }, { label: '席位', value: `${Object.keys(data.players).length} / ${data.maxPlayers}` }] }} onLeave={onLeave} onSettings={() => room.open('settings')} onInvite={() => room.open('invite')} onAddAI={seatIndex => session.submit('match_add_ai', { seatIndex })} onRemove={id => room.open('remove', id)} onReady={() => session.submit('match_ready', { ready: !data.players[data.playerID]?.ready })} onStart={() => room.open('start')} />}<StandardGameRoomPageDialogs themeClassName="azul-root" panel={room.panel} data={data} targetID={room.targetID} visibility={room.visibility} copyMessage={room.copyMessage} enabled={enabled} getPlayerName={getName} renderAvatar={avatar} inviteTitle="给朋友，留一间工坊。" settingsHint="经典彩色墙面与 60 秒时限固定。" startTitle="开始这份作品？" startFacts={facts} startHint="经典局从空白棋盘与 0 分开始。" onVisibilityChange={room.setVisibility} onCopyRoomID={() => void room.copyRoomID()} onCopyInviteURL={() => void room.copyInviteURL()} onSaveSettings={() => { if (session.submit('room_update_settings', { visibility: room.visibility })) room.close(); }} onConfirmRemove={() => { if (session.submit('match_remove_player', { playerID: room.targetID })) room.close(); }} onConfirmStart={() => { if (session.submit('match_begin')) room.close(); }} onClose={room.close} /></>;
}
