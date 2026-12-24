import type { PendingCommand, Snapshot } from './session';
export function confirmsCommand(command: PendingCommand, next: Snapshot) {
  if (next.seq <= command.before.seq) return false;
  if (!command.type.startsWith('game_') || command.type === 'game_ready') return true;
  if (next.type !== 'ROOM_SYNC' || command.before.type !== 'ROOM_SYNC') return false;
  const beforeID = command.before.roomData.activityLog.at(-1)?.id ?? 0;
  const kind = command.type === 'game_build' ? `build_${String(command.payload.building)}` : command.type === 'game_roll_dice' ? 'roll' : command.type.slice(5);
  return next.roomData.activityLog.some(action => action.id > beforeID && action.playerID === next.playerId && action.kind === kind)
    || next.roomData.gameStatus === 'end' || command.type === 'game_cancel_trade' && !next.roomData.offer;
}
