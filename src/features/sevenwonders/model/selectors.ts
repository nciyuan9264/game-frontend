import type { PendingCommand, Snapshot } from './session';
export function confirmsCommand(command: PendingCommand, next: Snapshot) {
 if (next.seq <= command.before.seq) return false;
 if (next.type === 'ROOM_SYNC' && command.type.startsWith('game_') && command.type !== 'game_ready') {
  const action = next.roomData.lastAction;
  return !!action && action.playerID === next.playerId && (command.type !== 'game_play_building' || action.cardID === command.payload.cardID && action.kind === command.payload.mode) && (command.type !== 'game_draft_wonder' || action.wonderID === command.payload.wonderID) && (command.type !== 'game_choose_progress' || action.tokenID === command.payload.tokenID) && (command.type !== 'game_resolve_wonder' || action.cardID === command.payload.cardID);
 }
 return true;
}
