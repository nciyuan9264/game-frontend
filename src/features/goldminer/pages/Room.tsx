import { GameSelect } from '@/components/GameUI/GameSelect';
import { Users, Clock, Gem } from 'lucide-react';
import { StandardGameRoomPage, StandardGameRoomPageDialogs } from '@/components/GameUI/GameRoomPage';
import { useGameRoomPage } from '@/features/game-core/hooks/useGameRoomPage';
import type { MinerSession } from '../hooks/session';
import { nameOf, type MatchSnapshot } from '../model/session';
import { Avatar, Mark } from '../components/Shell';
export function Room({ data, session, onLeave }: {
    data: MatchSnapshot;
    session: MinerSession;
    onLeave: () => void;
}) { const room = useGameRoomPage({ ...data, inviteURL: `${location.origin}/game/goldminer/match?roomID=${encodeURIComponent(data.roomID)}` }); const enabled = session.connection.status === 'connected' && !session.pending; const mode = data.setup?.goldminer?.mode ?? 'cooperative'; const rules = data.setup?.goldminer?.rules; const name = (id: string) => nameOf(id, data.players), avatar = (p: {
    name: string;
    avatar?: string;
    ai: boolean;
}, size: number) => <Avatar {...p} size={size}/>; const facts = [{ icon: <Users />, label: '人数', value: mode === 'competitive' ? '2–8人' : '1–8人' }, { icon: <Clock />, label: '每回合', value: `${rules?.roundSeconds ?? 60}秒` }, { icon: <Gem />, label: '模式', value: mode === 'competitive' ? '对抗' : '合作' }]; return <><StandardGameRoomPage gameType="goldminer" data={data} minPlayers={mode === 'competitive' ? 2 : 1} enabled={enabled} pending={!!session.pending} getPlayerName={name} renderAvatar={avatar} media={<Mark size={72}/>} copy={{ facts, summary: [{ label: '目标', value: '累计现金达标' }, { label: '道具', value: '五种经典道具' }, { label: '回合', value: '最多八回合' }] }} onLeave={onLeave} onSettings={() => room.open('settings')} onInvite={() => room.open('invite')} onAddAI={seatIndex => session.submit('match_add_ai', { seatIndex })} onRemove={id => room.open('remove', id)} onReady={() => session.submit('match_ready', { ready: !data.players[data.playerID]?.ready })} onStart={() => room.open('start')} extension={<label className="gm-fields">采矿模式<GameSelect label="采矿模式" value={mode} disabled={!enabled || data.playerID !== data.ownerID} onChange={value => rules && session.submit('game_configure', {mode:value,rules})} options={data.maxPlayers < 2 ? [{value:"cooperative",label:"合作采矿"}] : [{value:"cooperative",label:"合作采矿"},{value:"competitive",label:"限时对抗"}]}/></label>}/><StandardGameRoomPageDialogs themeClassName="goldminer-root" panel={room.panel} data={data} targetID={room.targetID} copyMessage={room.copyMessage} enabled={enabled} getPlayerName={name} renderAvatar={avatar} inviteTitle="邀请矿友，一起开工" settingsHint="模式由房主选择，现金跨回合累计。" startTitle="开始采矿？" startFacts={facts} startHint="三秒倒数后同时挖矿，物品先到先得。" onCopyRoomID={() => void room.copyRoomID()} onCopyInviteURL={() => void room.copyInviteURL()} onUpdateVisibility={visibility => session.submit('room_update_settings', {visibility})} onConfirmRemove={() => { if (session.submit('match_remove_player', { playerID: room.targetID }))
    room.close(); }} onConfirmStart={() => { if (session.submit('match_begin'))
    room.close(); }} onClose={room.close}/></>; }
