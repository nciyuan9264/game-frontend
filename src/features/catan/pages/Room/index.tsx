
import { Clock3, Layers3, Users } from 'lucide-react';

import { StandardGameRoomPage, StandardGameRoomPageDialogs } from '@/components/GameUI/GameRoomPage';

import { useGameRoomPage } from '@/features/game-core/hooks/useGameRoomPage';
import type { CatanSession } from '../../hooks/useCatanSession';
import { playerName, type MatchSnapshot } from '../../model/session';
import { catanRoomInviteURL } from '../../model/adapters';
import { CatanMark, PlayerAvatar } from '../../components/AppShell';

export function Room({ session, data, onLeave }: { session: CatanSession; data: MatchSnapshot; onLeave: () => void }) {

  const room = useGameRoomPage({ ...data, inviteURL: catanRoomInviteURL(data.roomID) });
  const enabled = session.connection.status === 'connected' && !session.pending;


  const getName = (id: string) => playerName(id, data.players);
  const avatar = (player: { name: string; avatar?: string; ai: boolean }, size: number) => <PlayerAvatar {...player} size={size} />;
  const facts = [{ icon: <Users />, label: '人数', value: '3–4 人' }, { icon: <Layers3 />, label: '规则', value: '经典基础版' }, { icon: <Clock3 />, label: '每手时限', value: '120 秒' }];
  return <>{<StandardGameRoomPage gameType="catan" data={data} minPlayers={3} enabled={enabled} pending={!!session.pending} getPlayerName={getName} renderAvatar={avatar} media={<CatanMark size={72} />} copy={{ facts, summary: [{ label: '规则', value: '基础版' }, { label: '资源', value: '五种资源' }, { label: '席位', value: `${Object.keys(data.players).length} / ${data.maxPlayers}` }] }} onLeave={onLeave} onSettings={() => room.open('settings')} onInvite={() => room.open('invite')} onAddAI={seatIndex => session.submit('match_add_ai', { seatIndex })} onRemove={id => room.open('remove', id)} onReady={() => session.submit('match_ready', { ready: !data.players[data.playerID]?.ready })} onStart={() => room.open('start')} />}<StandardGameRoomPageDialogs themeClassName="catan-root" panel={room.panel} data={data} targetID={room.targetID} visibility={room.visibility} copyMessage={room.copyMessage} enabled={enabled} getPlayerName={getName} renderAvatar={avatar} inviteTitle="给朋友，留一间海岛。" settingsHint="基础版卡坦岛与 120 秒时限固定。" startTitle="开始这份远征？" startFacts={facts} startHint="经典局从两轮村庄与道路放置开始。" onVisibilityChange={room.setVisibility} onCopyRoomID={() => void room.copyRoomID()} onCopyInviteURL={() => void room.copyInviteURL()} onSaveSettings={() => { if (session.submit('room_update_settings', { visibility: room.visibility })) room.close(); }} onConfirmRemove={() => { if (session.submit('match_remove_player', { playerID: room.targetID })) room.close(); }} onConfirmStart={() => { if (session.submit('match_begin')) room.close(); }} onClose={room.close} /></>;
}
