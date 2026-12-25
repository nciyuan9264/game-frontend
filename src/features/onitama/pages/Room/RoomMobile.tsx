import { Grid3X3, Repeat2, Timer } from 'lucide-react';
import { StandardGameRoomPage } from '@/components/GameUI/GameRoomPage';
import { PlayerAvatar } from '../../components/AppShell';
import { Brand, Disc } from '../../components/Artwork';
import { playerName } from '../../model/session';
import { type RoomProps } from './parts';
import styles from './index.module.less';

export function RoomMobile(props: RoomProps & { onLeave: () => void }) {
  const { data } = props;
  const playerCount = Object.keys(data.players).length;
  return <StandardGameRoomPage gameType="onitama"
    data={data}
    enabled={props.enabled}
    pending={props.pending}
    getPlayerName={id => playerName(id, data.players)}
    renderAvatar={(player, size) => <PlayerAvatar name={player.name}
      avatar={player.avatar} ai={player.ai} size={size} />}
    renderSeatDecoration={(_player, index) => <Disc
      side={index === 0 ? 'blue' : 'red'} className={styles.sideMarker} />}
    copy={{ facts: [
        { icon: <Grid3X3 />, label: '棋盘', value: '5 × 5' },
        { icon: <Timer />, label: '回合', value: '60 秒' },
        { icon: <Repeat2 />, label: '招式', value: '16 取 5' },
      ], summary: [
        { label: '玩法', value: '经典御神乐棋' },
        { label: '招式与先手', value: '开局随机确定' },
        { label: '已入座', value: `${playerCount} / 2 人` },
      ] }}
    media={<><div className={styles.boardPattern} aria-hidden="true" />
      <Brand small /></>}
    classNames={{ seat: styles.mobileSeat }}
    onLeave={props.onLeave}
    onSettings={props.onSettings}
    onInvite={props.onInvite}
    onAddAI={props.onAddAI}
    onRemove={props.onRemove}
    onReady={props.onReady}
    onStart={props.onStart}
  />;
}
