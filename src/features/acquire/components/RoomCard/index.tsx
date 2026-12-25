import { GameRoomCard } from '@/components/GameUI/GameRoomCard';
import { roomOwnerProfile } from '@/features/game-core/model/room';
import type { AcquireRoom } from '../../model/types';
import { roomEntry } from '../../model/adapters';
import { PlayerAvatar } from '../AppShell';

const TILE_COUNT = 108;
export function RoomCard({ room, userID, onEnter }: {
  room: AcquireRoom; userID: string; onEnter: (room: AcquireRoom) => void;
}) {
  const entry = roomEntry(room, { userID });
  const owner = roomOwnerProfile(room);
  const bots = room.roomPlayer.filter(player => player.ai).length;
  const legacyCurrent = room.status === 'match' ? 0
    : typeof room.emptyTileCount === 'number' ? TILE_COUNT - room.emptyTileCount : undefined;
  const progress = room.progressTotal && room.progressTotal > 0
    ? { current: room.progressCurrent ?? 0, total: room.progressTotal, label: '对局进度' }
    : legacyCurrent != null ? { current: legacyCurrent, total: TILE_COUNT, label: '对局进度' } : undefined;
  return <GameRoomCard roomID={room.roomID} ownerName={owner.name}
    ownerAvatar={<PlayerAvatar name={owner.name} avatar={owner.avatar} size={24} />}
    playerCount={room.roomPlayer.length} maxPlayers={room.maxPlayers}
    privateRoom={room.visibility === 'private'}
    status={room.status === 'match' ? '等待入座' : room.status === 'end' ? '已结束' : '对局中'}
    progress={progress && { ...progress, description: `含 ${bots} 位人机` }}
    actionLabel={entry.label} actionAriaLabel={`${entry.label} ${room.roomID}`}
    actionDisabled={!entry.allowed} onEnter={() => onEnter(room)} />;
}
