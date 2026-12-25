
import { Clock3, Layers3, Users } from 'lucide-react';

import { StandardGameRoomPage, StandardGameRoomPageDialogs } from '@/components/GameUI/GameRoomPage';

import { useGameRoomPage } from '@/features/game-core/hooks/useGameRoomPage';
import type { YahtzeeSession } from '../../hooks/useYahtzeeSession';
import { playerName, type MatchSnapshot } from '../../model/session';
import { yahtzeeRoomInviteURL } from '../../model/adapters';
import { YahtzeeMark, PlayerAvatar } from '../../components/AppShell';

export function Room({ session, data, onLeave }: { session: YahtzeeSession; data: MatchSnapshot; onLeave: () => void }) {

  const room = useGameRoomPage({ ...data, inviteURL: yahtzeeRoomInviteURL(data.roomID) });
  const enabled = session.connection.status === 'connected' && !session.pending;


  const getName = (id: string) => playerName(id, data.players);
  const avatar = (player: { name: string; avatar?: string; ai: boolean }, size: number) => <PlayerAvatar {...player} size={size} />;
  const facts = [{ icon: <Users />, label: '人数', value: '1–4 人' }, { icon: <Layers3 />, label: '规则', value: '经典经典版' }, { icon: <Clock3 />, label: '每手时限', value: '120 秒' }];
  return <>{<StandardGameRoomPage gameType="yahtzee" data={data} minPlayers={1} enabled={enabled} pending={!!session.pending} getPlayerName={getName} renderAvatar={avatar} media={<YahtzeeMark size={72} />} copy={{ facts, summary: [{ label: '规则', value: '经典版' }, { label: '骰子', value: '五颗骰子' }, { label: '席位', value: `${Object.keys(data.players).length} / ${data.maxPlayers}` }] }} onLeave={onLeave} onSettings={() => room.open('settings')} onInvite={() => room.open('invite')} onAddAI={seatIndex => session.submit('match_add_ai', { seatIndex })} onRemove={id => room.open('remove', id)} onReady={() => session.submit('match_ready', { ready: !data.players[data.playerID]?.ready })} onStart={() => room.open('start')} />}<StandardGameRoomPageDialogs themeClassName="yahtzee-root" panel={room.panel} data={data} targetID={room.targetID} visibility={room.visibility} copyMessage={room.copyMessage} enabled={enabled} getPlayerName={getName} renderAvatar={avatar} inviteTitle="给朋友，留一间骰桌。" settingsHint="经典版Yahtzee与 120 秒时限固定。" startTitle="开始这份牌局？" startFacts={facts} startHint="每位玩家填写十三项；每手最多掷三次。" onVisibilityChange={room.setVisibility} onCopyRoomID={() => void room.copyRoomID()} onCopyInviteURL={() => void room.copyInviteURL()} onSaveSettings={() => { if (session.submit('room_update_settings', { visibility: room.visibility })) room.close(); }} onConfirmRemove={() => { if (session.submit('match_remove_player', { playerID: room.targetID })) room.close(); }} onConfirmStart={() => { if (session.submit('match_begin')) room.close(); }} onClose={room.close} /></>;
}
