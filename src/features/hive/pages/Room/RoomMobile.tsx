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
  return <StandardGameRoomPage gameType="hive"
    data={data}
    enabled={props.enabled}
    pending={props.pending}
    getPlayerName={id => playerName(id, data.players)}
    renderAvatar={(player, size) => <PlayerAvatar name={player.name}
      avatar={player.avatar} ai={player.ai} size={size} />}
    renderSeatDecoration={(_player, index) => <Disc
      side={index === 0 ? 'white' : 'black'} className={styles.sideMarker} />}
    copy={{ facts: [
        { icon: <Grid3X3 />, label: '棋盘', value: '无边界' },
        { icon: <Timer />, label: '回合', value: '120 秒' },
        { icon: <ShieldCheck />, label: '棋子', value: '每方 11 枚' },
      ], summary: [
        { label: '玩法', value: '基础虫棋' },
        { label: '棋子', value: '每方 11 枚' },
        { label: '已入座', value: `${playerCount} / 2 人` },
      ] }}
    media={<><div className={styles.boardPattern} aria-hidden="true" />
      <Brand small /></>}
    onLeave={props.onLeave}
    onSettings={props.onSettings}
    onInvite={props.onInvite}
    onAddAI={props.onAddAI}
    onRemove={props.onRemove}
    onReady={props.onReady}
    onStart={props.onStart}
  />;
}
