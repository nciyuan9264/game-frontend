import { useState } from 'react';
import { Check, Clock3, Footprints, LockKeyhole, Shield, Users } from 'lucide-react';
import { playerDisplayName } from '@/features/game-core/model/room';
import { StandardGameRoomPage, StandardGameRoomPageDialogs } from '@/components/GameUI/GameRoomPage';

import {
  fugitiveRoomInviteURL,
} from '../../model/adapters';
import {
  fugitiveDialogThemeClassName,
  ProfileMonogram,
} from '../../components/AppShell';
import type { FugitiveSession } from '../../hooks/useFugitiveSession';
import type { MatchSnapshot } from '../../model/session';
import type {
  Role,
  Visibility,
} from '../../model/types';
import { roleName } from '../../components/Visual';

const otherRole = (role: Role): Role =>
  role === 'fugitive' ? 'marshal' : 'fugitive';

export function Room({
  session,
  data,
  onLeave,
}: {
  session: FugitiveSession;
  data: MatchSnapshot;
  onLeave: () => void;
}) {

  const [panel, setPanel] = useState<
    'settings' | 'invite' | 'remove' | 'start'
  >();
  const [target, setTarget] = useState('');
  const [copyMessage, setCopyMessage] = useState('');
  const [visibility, setVisibility] = useState<Visibility>(data.visibility);
  const enabled = session.connection.status === 'connected' && !session.pending;
  const owner = data.playerID === data.ownerID;


  const hostRole = data.players[data.ownerID]?.gameRole ?? 'fugitive';
  const selfRole = data.players[data.playerID]?.gameRole
    ?? (owner ? hostRole : otherRole(hostRole));

  const inviteURL = fugitiveRoomInviteURL(data.roomID);

  const close = () => setPanel(undefined);
  const copy = async (value: string, message: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopyMessage(message);
    } catch {
      setCopyMessage('复制未成功，请选中房间号手动复制');
    }
  };
  const openSettings = () => {
    setVisibility(data.visibility);
    setPanel('settings');
  };
  const getPlayerName = (playerID: string) =>
    playerDisplayName(data.players[playerID], playerID);
  const renderMobileAvatar = (
    player: { name: string; avatar?: string; ai?: boolean },
    _size: number,
  ) => <ProfileMonogram profile={{
    name: player.name,
    avatar: player.avatar,
  }} ai={player.ai} className="avatar" />;


{
    const rolePicker = owner
      ? <div className="waiting-role-picker"><span>你的身份</span>
        <div>{(['fugitive', 'marshal'] as const).map(role =>
          <button type="button" key={role} aria-label={`选择${roleName(role)}`}
            aria-pressed={selfRole === role}
            className={selfRole === role ? 'selected' : ''}
            disabled={!enabled}
            onClick={() => session.submit('match_select_role', { role })}>
            {role === 'fugitive'
              ? <Footprints size={15} /> : <Shield size={15} />}
            {roleName(role)}{selfRole === role && <Check size={13} />}
          </button>)}</div>
        <small>切换身份时，另一席自动获得相反身份。</small>
      </div>
      : <p className="room-seat-note"><LockKeyhole size={14} />
        你已加入{roleName(selfRole)}席位；每局身份由房主选择。
      </p>;
    return <><StandardGameRoomPage gameType="fugitive"
        data={data}
        enabled={enabled}
        pending={!!session.pending}
        getPlayerName={getPlayerName}
        getPlayerRole={(_id, player, index) => roleName(player.gameRole
          ?? (index === data.players[data.ownerID]?.seatIndex
            ? hostRole : otherRole(hostRole)))}
        renderAvatar={renderMobileAvatar}
        copy={{ facts: [
            { icon: <Users />, label: '人数', value: '固定 2 人' },
            { icon: <Clock3 />, label: '思考时间', value: '120 秒' },
            { icon: <Shield />, label: '身份', value: roleName(selfRole) },
          ], summary: [
            { label: '规则', value: '二版基础 · 固定 2 人' },
            { label: '身份', value: roleName(selfRole) },
          ] }}
        extension={rolePicker}
        onLeave={onLeave}
        onSettings={openSettings}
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
        inviteTitle="把下一步，留给朋友。"
        settingsHint="每回合固定 120 秒。"
        startTitle="让追逐开始？"
        startFacts={[
          { icon: <Users />, label: '本场人数', value: '2 人' },
          { icon: <Footprints />, label: '逃亡者', value: '抵达 42' },
          { icon: <Shield />, label: '追捕者', value: '找出全部' },
        ]}
        startHint="逃亡者先放置 1–2 个藏身点，追捕者随后抽取两张线索并开始搜查。"
        themeClassName={fugitiveDialogThemeClassName}
        onVisibilityChange={setVisibility}
        onCopyRoomID={() => void copy(data.roomID, '房间号已复制')}
        onCopyInviteURL={() => void copy(inviteURL, '邀请链接已复制')}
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
