
import { Clock3, Layers3, Users } from 'lucide-react';

import { StandardGameRoomPage, StandardGameRoomPageDialogs } from '@/components/GameUI/GameRoomPage';

import { useGameRoomPage } from '@/features/game-core/hooks/useGameRoomPage';
import type { CarcassonneSession } from '../../hooks/useCarcassonneSession';
import { playerName, type MatchSnapshot } from '../../model/session';
import { carcassonneRoomInviteURL } from '../../model/adapters';
import { CarcassonneMark, PlayerAvatar } from '../../components/AppShell';

export function Room({ session, data, onLeave }: { session: CarcassonneSession; data: MatchSnapshot; onLeave: () => void }) {

  const room = useGameRoomPage({ ...data, inviteURL: carcassonneRoomInviteURL(data.roomID) });
  const enabled = session.connection.status === 'connected' && !session.pending;


  const getName = (id: string) => playerName(id, data.players);
  const avatar = (player: { name: string; avatar?: string; ai: boolean }, size: number) => <PlayerAvatar {...player} size={size} />;
  const facts = [{ icon: <Users />, label: '人数', value: '2–5 人' }, { icon: <Layers3 />, label: '规则', value: '基础版 · 含农夫' }, { icon: <Clock3 />, label: '每手时限', value: '60 秒' }];
  return <>{<StandardGameRoomPage gameType="carcassonne" data={data} minPlayers={2} enabled={enabled} pending={!!session.pending} getPlayerName={getName} renderAvatar={avatar} media={<CarcassonneMark size={88} />} copy={{ facts, summary: [{ label: '规则', value: '城市与农田' }, { label: '地块', value: '72 块基础地块' }, { label: '席位', value: `${Object.keys(data.players).length} / ${data.maxPlayers}` }] }} onLeave={onLeave} onSettings={() => room.open('settings')} onInvite={() => room.open('invite')} onAddAI={seatIndex => session.submit('match_add_ai', { seatIndex })} onRemove={id => room.open('remove', id)} onReady={() => session.submit('match_ready', { ready: !data.players[data.playerID]?.ready })} onStart={() => room.open('start')} />}<StandardGameRoomPageDialogs themeClassName="carcassonne-root" panel={room.panel} data={data} targetID={room.targetID} visibility={room.visibility} copyMessage={room.copyMessage} enabled={enabled} getPlayerName={getName} renderAvatar={avatar} inviteTitle="给朋友，留一张牌桌。" settingsHint="经典基础版 · 含农夫与 60 秒时限固定。" startTitle="开始这片风景？" startFacts={facts} startHint="从起始地块与 0 分开始。" onVisibilityChange={room.setVisibility} onCopyRoomID={() => void room.copyRoomID()} onCopyInviteURL={() => void room.copyInviteURL()} onSaveSettings={() => { if (session.submit('room_update_settings', { visibility: room.visibility })) room.close(); }} onConfirmRemove={() => { if (session.submit('match_remove_player', { playerID: room.targetID })) room.close(); }} onConfirmStart={() => { if (session.submit('match_begin')) room.close(); }} onClose={room.close} /></>;
}
