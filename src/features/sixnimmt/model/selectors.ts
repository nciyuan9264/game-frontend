import {
  phaseKey,
  selfID,
  type GameSnapshot,
  type PendingCommand,
  type Snapshot,
} from './session';

export const isSelecting = (data?: GameSnapshot) =>
  data?.roomData.gameStatus === 'selecting';

export const isMyRowChoice = (data?: GameSnapshot) =>
  data?.roomData.gameStatus === 'chooseRow'
  && data.roomData.pendingChoice?.playerID === data.playerId;

export function confirmsCommand(
  command: PendingCommand,
  next: Snapshot,
): boolean {
  const before = command.before;
  if (['game_lock_card', 'game_unlock_card', 'game_choose_row'].includes(command.type)) {
    if (before.type !== 'ROOM_SYNC' || next.type !== 'ROOM_SYNC' || before.matchID !== next.matchID || next.seq <= before.seq) return false;
    const self = before.playerId;
    if (command.type === 'game_lock_card') {
      const card = Number(command.payload.card), resolution = next.roomData.lastResolution;
      return next.privateData.lockedCard === card && !!next.playerData[self]?.locked
        || !!resolution && resolution.roundNo === before.roomData.roundNo && resolution.turnNo === before.roomData.turnNo && resolution.selections.some(item => item.playerID === self && item.card === card);
    }
    if (command.type === 'game_unlock_card') return next.roomData.gameStatus === 'selecting' && next.roomData.roundNo === before.roomData.roundNo && next.roomData.turnNo === before.roomData.turnNo && next.privateData.lockedCard == null && !next.playerData[self]?.locked;
    const resolution = next.roomData.lastResolution;
    return !!resolution && resolution.resolutionID === before.roomData.lastResolution?.resolutionID && resolution.placements.some(item => item.playerID === self && item.card === before.roomData.pendingChoice?.card && item.rowIndex === Number(command.payload.rowIndex));
  }
  if (phaseKey(before) !== phaseKey(next)) return true;
  if (before.type === 'MATCH_SYNC' && next.type === 'MATCH_SYNC') {
    switch (command.type) {
      case 'match_ready':
        return next.players[selfID(next)]?.ready === command.payload.ready;
      case 'room_update_settings':
        return next.visibility === command.payload.visibility;
      case 'match_add_ai':
        return Object.keys(next.players).some(
          id => !before.players[id] && next.players[id].ai,
        );
      case 'match_remove_player':
        return !next.players[String(command.payload.playerID)];
    }
  }
  return false;
}
