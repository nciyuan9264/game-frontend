import { useState } from 'react';
import { Brain, Check, Cpu, Dices } from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { StandardGameRoomPageDialogs } from '@/components/GameUI/GameRoomPage';
import { PlayerAvatar } from '../../components/AppShell';
import { Dialog } from '../../components/Dialog';
import type { OthelloSession } from '../../hooks/useOthelloSession';

import { othelloRoomInviteURL } from '../../model/adapters';
import { playerName, type MatchSnapshot } from '../../model/session';
import type { AIDifficulty, Visibility } from '../../model/types';
import rootStyles from '../../styles/root.module.less';

import { RoomMobile } from './RoomMobile';
import styles from './index.module.less';

const difficultyOptions: Array<{
  value: AIDifficulty;
  label: string;
  description: string;
  icon: typeof Dices;
}> = [
  {
    value: 'easy',
    label: '简单',
    description: '从合法落点中随机选择',
    icon: Dices,
  },
  {
    value: 'medium',
    label: '中等',
    description: '使用位置与行动力评估',
    icon: Brain,
  },
  {
    value: 'hard',
    label: '困难',
    description: '使用 Edax 引擎分析',
    icon: Cpu,
  },
];

export function Room({
  session,
  data,
  onLeave,
}: {
  session: OthelloSession;
  data: MatchSnapshot;
  onLeave: () => void;
}) {

  const [panel, setPanel] = useState<
    'invite' | 'settings' | 'remove' | 'start' | 'ai'
  >();
  const [target, setTarget] = useState('');
  const [targetSeat, setTargetSeat] = useState<number>();
  const [aiDifficulty, setAIDifficulty] = useState<AIDifficulty>('medium');
  const [visibility, setVisibility] = useState<Visibility>(data.visibility);
  const [copyMessage, setCopyMessage] = useState('');
  const enabled = session.connection.status === 'connected' && !session.pending;


  const inviteURL = othelloRoomInviteURL(data.roomID);
  const close = () => setPanel(undefined);
  const copy = async (value: string, message: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopyMessage(message);
    } catch {
      setCopyMessage('复制未成功，请稍后重试');
    }
  };
  const roomProps = {
    data,
    enabled,
    pending: !!session.pending,
    onAddAI: (seatIndex?: number) => {
      setTargetSeat(seatIndex);
      setAIDifficulty('medium');
      setPanel('ai');
    },
    onRemove: (playerID: string) => {
      setTarget(playerID);
      setPanel('remove');
    },
    onReady: () => {
      session.submit('match_ready', {
        ready: !data.players[data.playerID]?.ready,
      });
    },
    onStart: () => setPanel('start' as const),
    onInvite: () => {
      setCopyMessage('');
      setPanel('invite' as const);
    },
    onSettings: () => {
      setVisibility(data.visibility);
      setPanel('settings' as const);
    },
  };
  const aiDialog = panel === 'ai' && <Dialog
    title="选择人机难度"
    eyebrow="CHOOSE AI LEVEL"
    onClose={close}
    footer={<><ActionButton onClick={close}>取消</ActionButton>
      <ActionButton variant="primary" disabled={!enabled}
        onClick={() => {
          if (session.submit('match_add_ai', {
            seatIndex: targetSeat,
            aiDifficulty,
          })) close();
        }}>添加人机</ActionButton></>}>
    <div className={styles.difficultyOptions}>
      {difficultyOptions.map(option => {
        const Icon = option.icon;
        return <button type="button" key={option.value}
          disabled={!enabled}
          aria-pressed={aiDifficulty === option.value}
          onClick={() => setAIDifficulty(option.value)}>
          <Icon size={20} />
          <span><b>{option.label}</b><small>{option.description}</small></span>
          {aiDifficulty === option.value && <Check size={15} />}
        </button>;
      })}
    </div>
  </Dialog>;

{
    const renderAvatar = (
      player: { name: string; avatar?: string; ai: boolean },
      size: number,
    ) => <PlayerAvatar name={player.name} avatar={player.avatar}
      ai={player.ai} size={size} />;
    return <><RoomMobile {...roomProps} onLeave={onLeave} /><StandardGameRoomPageDialogs
        panel={panel === 'ai' ? undefined : panel}
        data={data}
        targetID={target}
        visibility={visibility}
        copyMessage={copyMessage}
        enabled={enabled}
        getPlayerName={id => playerName(id, data.players)}
        renderAvatar={renderAvatar}
        inviteTitle="给对面留一个位置"
        settingsHint="开局后不能修改棋室公开范围。"
        startTitle="让第一枚棋子落下？"
        startFacts={[
          { label: '棋盘', value: '8 × 8' },
          { label: '回合', value: '60 秒' },
          { label: '胜利', value: '终局子数最多' },
        ]}
        startHint="黑方先行，落子后翻转所有被夹住的白子。双方都无合法落点时，棋子更多的一方获胜。"
        themeClassName={rootStyles.root}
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
      />{aiDialog}</>;
  }
}
