import type { PendingCommand, Snapshot } from './session';
export function confirmsCommand(command: PendingCommand, next: Snapshot) {
  if (next.seq <= command.before.seq) return false;
  if (command.type === 'game_take_tiles' && next.type === 'ROOM_SYNC') return next.roomData.lastAction?.playerID === next.playerId && next.roomData.lastAction.source === command.payload.source && next.roomData.lastAction.color === command.payload.color && next.roomData.lastAction.row === command.payload.row;
  if (command.type === 'game_next_round' && next.type === 'ROOM_SYNC') return next.roomData.gameStatus !== 'round_result' || next.roomData.players[next.playerId]?.ready === true;
  return true;
}
