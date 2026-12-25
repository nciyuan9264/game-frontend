import { Grid3X3, ShieldCheck, Timer } from 'lucide-react';
import { StandardGameRoomPage } from '@/components/GameUI/GameRoomPage';
import { PlayerAvatar } from '../../components/AppShell';
import { Brand, Disc } from '../../components/Artwork';
import { playerName } from '../../model/session';
import { aiDifficultyLabel, type RoomProps } from './parts';
import styles from './index.module.less';

export function RoomMobile(props: RoomProps & { onLeave: () => void }) {
  const { data } = props;
  const playerCount = Object.keys(data.players).length;
  return <StandardGameRoomPage gameType="othello"
    data={data}
    enabled={props.enabled}
    pending={props.pending}
    getPlayerName={id => playerName(id, data.players)}
    getPlayerRole={(id, player, index) => <>
      {id === data.ownerID ? '房主' : player.ai
        ? aiDifficultyLabel(player.aiDifficulty) : '棋手'}
      <i aria-hidden="true"> · </i>
      {index === 0 ? '执黑' : '执白'}
    </>}
    renderAvatar={(player, size) => <PlayerAvatar name={player.name}
      avatar={player.avatar} ai={player.ai} size={size} />}
    renderSeatDecoration={(_player, index) => <Disc
      side={index === 0 ? 'black' : 'white'} className={styles.sideDisc} />}
    copy={{ facts: [
        { icon: <Grid3X3 />, label: '棋盘', value: '8 × 8' },
        { icon: <Timer />, label: '回合', value: '60 秒' },
        { icon: <ShieldCheck />, label: '规则', value: '服务端验证' },
      ], summary: [
        { label: '玩法', value: '经典黑白棋' },
        { label: '已入座', value: `${playerCount} / 2 人` },
      ] }}
    media={<><div className={styles.boardPattern} aria-hidden="true" />
      <Brand small /></>}
    classNames={{
      seatGrid: styles.mobileSeats,
      seat: styles.mobileSeat,
    }}
    onLeave={props.onLeave}
    onSettings={props.onSettings}
    onInvite={props.onInvite}
    onAddAI={props.onAddAI}
    onRemove={props.onRemove}
    onReady={props.onReady}
    onStart={props.onStart}
  />;
}
