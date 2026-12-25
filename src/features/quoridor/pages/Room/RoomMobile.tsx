import { Grid3X3, ShieldCheck, Timer } from 'lucide-react';
import { StandardGameRoomPage } from '@/components/GameUI/GameRoomPage';
import { PlayerAvatar } from '../../components/AppShell';
import { Brand, Disc } from '../../components/Artwork';
import { playerName } from '../../model/session';
import { type RoomProps } from './parts';
import styles from './index.module.less';

export function RoomMobile(props: RoomProps & { onLeave: () => void }) {
  const { data } = props;
  const playerCount = Object.keys(data.players).length;
  return <StandardGameRoomPage gameType="quoridor"
    data={data}
    enabled={props.enabled}
    pending={props.pending}
    getPlayerName={id => playerName(id, data.players)}
    renderAvatar={(player, size) => <PlayerAvatar name={player.name}
      avatar={player.avatar} ai={player.ai} size={size} />}
    renderSeatDecoration={(_player, index) => <Disc
      side={index === 0 ? 'south' : 'north'} className={styles.sideMarker} />}
    copy={{ facts: [
        { icon: <Grid3X3 />, label: '棋盘', value: '9 × 9' },
        { icon: <Timer />, label: '回合', value: '60 秒' },
        { icon: <ShieldCheck />, label: '围墙', value: '每方 10 道' },
      ], summary: [
        { label: '玩法', value: '经典步步为营' },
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
