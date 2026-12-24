import type { PendingCommand, Snapshot } from './session';
export function confirmsCommand(command: PendingCommand, next: Snapshot) {
  if (next.seq <= command.before.seq) return false;
  if (command.type === 'game_place_tile' && next.type === 'ROOM_SYNC') return next.roomData.activityLog.some(action => action.kind === 'place' && action.playerID === next.playerId && action.turnNumber === command.payload.turnNumber && action.tile?.x === command.payload.x && action.tile?.y === command.payload.y && action.tile?.rot === command.payload.rot);
  if (command.type === 'game_place_meeple' && next.type === 'ROOM_SYNC') return next.roomData.activityLog.some(action => action.kind === 'claim' && action.playerID === next.playerId && action.turnNumber === command.payload.turnNumber && action.feature === command.payload.feature);
  if (command.type === 'game_next_turn' && next.type === 'ROOM_SYNC') return next.roomData.turnNumber > Number(command.payload.turnNumber) || next.roomData.gameStatus === 'end';
  if (command.type === 'match_ready' && next.type === 'MATCH_SYNC') return next.players[next.playerID]?.ready === command.payload.ready;
  if (command.type === 'match_begin') return next.type === 'ROOM_SYNC';
  if (command.type === 'room_update_settings') return next.visibility === command.payload.visibility;
  if (command.type === 'match_remove_player' && next.type === 'MATCH_SYNC') return !next.players[String(command.payload.playerID)];
  if (command.type === 'match_add_ai' && next.type === 'MATCH_SYNC') return Object.values(next.players).some(player => player.ai && player.seatIndex === command.payload.seatIndex);
  return true;
}
