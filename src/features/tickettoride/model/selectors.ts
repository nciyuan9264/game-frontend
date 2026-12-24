import type { PendingCommand, Snapshot } from './session';
export function confirmsCommand(command: PendingCommand, next: Snapshot) {
 if (next.seq <= command.before.seq) return false;
 if (!command.type.startsWith('game_') || command.type === 'game_ready') return true;
 if (next.type !== 'ROOM_SYNC' || command.before.type !== 'ROOM_SYNC') return false;
 const beforeID = command.before.roomData.activityLog.at(-1)?.id ?? 0;
 return next.roomData.activityLog.some(a => a.id > beforeID && a.playerID === next.playerId && a.kind === command.type);
}
