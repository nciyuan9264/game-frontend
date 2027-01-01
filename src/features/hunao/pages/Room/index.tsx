import { useEffect, useRef, useState } from 'react';
import { GameSelect } from '@/components/GameUI/GameSelect';
import { Flag, Settings2, Users } from 'lucide-react';
import { StandardGameRoomPage, StandardGameRoomPageDialogs } from '@/components/GameUI/GameRoomPage';
import { ResponsiveDialog } from '@/components/GameUI/ResponsiveDialog';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { useGameRoomPage } from '@/features/game-core/hooks/useGameRoomPage';
import { Avatar } from '../../components/Shell';
import { RoomArtwork } from '../../components/RoomArtwork';
import type { HunaoSession } from '../../hooks/useHunaoSession';
import { playerName, type MatchSnapshot } from '../../model/session';
export function Room({ session, data, onLeave }: { session: HunaoSession; data: MatchSnapshot; onLeave: () => void }) {
  const room = useGameRoomPage({ ...data, inviteURL: `${location.origin}/game/hunao/match?roomID=${encodeURIComponent(data.roomID)}` });
  const [configure, setConfigure] = useState(false), [mode, setMode] = useState('draft'), [schedule, setSchedule] = useState('alternating');
  useEffect(() => { setMode(data.setup?.mode ?? 'draft'); setSchedule(data.setup?.schedule ?? 'alternating'); }, [data.setup?.mode, data.setup?.schedule]);
  const configRequest = useRef<{ version: number; mode: string; schedule: string }>();
  useEffect(() => {
    const request = configRequest.current;
    if (request && data.phaseVersion > request.version && data.setup?.mode === request.mode && data.setup?.schedule === request.schedule && !session.pending) { configRequest.current = undefined; setConfigure(false); }
    if (room.panel === 'remove' && room.targetID && !data.players[room.targetID]) room.close();
  }, [data.phaseVersion, data.setup?.mode, data.setup?.schedule, data.players, session.pending, room.panel, room.targetID, room.close]);
  const enabled = session.connection.status === 'connected' && !session.pending;
  const getName = (id: string) => playerName(id, data.players);
  const avatar = (player: { name: string; avatar?: string; ai: boolean }, size: number) => <Avatar {...player} size={size} />;
  const facts = [{ icon: <Users />, label: '人数', value: '3–6 人' }, { icon: <Flag />, label: '赛程', value: '四场竞速' }];
  return <><StandardGameRoomPage gameType="hunao" data={data} minPlayers={3} enabled={enabled} pending={!!session.pending} getPlayerName={getName} renderAvatar={avatar} media={<RoomArtwork />} mediaPlacement="lead" copy={{ facts, summary: [{ label: '招募', value: data.setup?.mode === 'random' ? '随机组队' : '经典选秀' }, { label: '赛道', value: data.setup?.schedule === 'mild' ? '全程温和' : '温和 / 狂野交替' }, { label: '选手', value: '36 名基础选手' }] }} extension={data.ownerID === data.playerID && <div className="hn-room-options" data-hunao-room-options><ActionButton disabled={!enabled} onClick={() => setConfigure(true)}><Settings2 size={16} />赛程与组队</ActionButton></div>} onLeave={onLeave} onSettings={() => room.open('settings')} onInvite={() => room.open('invite')} onAddAI={seatIndex => session.submit('match_add_ai', { seatIndex })} onRemove={id => room.open('remove', id)} onReady={() => session.submit('match_ready', { ready: !data.players[data.playerID]?.ready })} onStart={() => room.open('start')} />
    <StandardGameRoomPageDialogs themeClassName="hunao-root" panel={room.panel} data={data} targetID={room.targetID} copyMessage={room.copyMessage} enabled={enabled} getPlayerName={getName} renderAvatar={avatar} inviteTitle="给朋友留个运动会席位" settingsHint="标准 3–6 人，每次能力决策最多等待 120 秒。" startTitle="怪队友到齐，开始招募？" startFacts={facts} startHint="每人四名选手，每场秘密派出一名；第二名产生后立即结束本场。" onCopyRoomID={() => void room.copyRoomID()} onCopyInviteURL={() => void room.copyInviteURL()} settingsFeedback={session.feedback} onUpdateVisibility={visibility => session.submit('room_update_settings', { visibility })} onConfirmRemove={() => { session.submit('match_remove_player', { playerID: room.targetID }); }} onConfirmStart={() => { session.submit('match_begin'); }} onClose={room.close} />
    {configure && <ResponsiveDialog themeClassName="hunao-root" title="赛程与组队" onClose={() => { configRequest.current = undefined; setConfigure(false); }} footer={<ActionButton variant="primary" disabled={!enabled} onClick={() => { if (session.submit('game_configure', { mode, schedule })) configRequest.current = { version: data.phaseVersion, mode, schedule }; }}>保存设置</ActionButton>}><label className="hn-form-field">招募方式<GameSelect label="招募方式" value={mode} onChange={setMode} options={[{ value: 'draft', label: '经典两轮蛇形选秀' }, { value: 'random', label: '随机组队' }]} /></label><label className="hn-form-field">四场赛程<GameSelect label="四场赛程" value={schedule} onChange={setSchedule} options={[{ value: 'alternating', label: '温和 / 狂野 / 温和 / 狂野' }, { value: 'mild', label: '全程温和' }]} /></label>{session.feedback && <p role="alert">{session.feedback}</p>}<p>随机组队由服务器从完整牌库发牌，每人四名选手。</p></ResponsiveDialog>}
  </>;
}
