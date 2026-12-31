import type { CascadiaRoomView } from '@/api/generated/game-platform';
import { parseRealtimeEnvelope, type RealtimeCommandResult, type RealtimeErrorMessage } from '@/features/game-core/model/realtime';
import type { SessionPendingCommand, SessionSnapshotBase } from '@/features/game-core/model/session';
import { ANIMALS, habitatNames, pointKey, type Cell, type Player, type Tile, type Visibility } from './types';
export interface MatchSnapshot extends SessionSnapshotBase {
  type: 'MATCH_SYNC'; ownerID: string; playerID: string; status: string; visibility: Visibility;
  maxPlayers: number; playerOrder: string[]; players: Record<string, Player>; cards: Record<string, string>;
}
export interface GameSnapshot extends SessionSnapshotBase, CascadiaRoomView { type: 'ROOM_SYNC' }
export type Snapshot = MatchSnapshot | GameSnapshot;
export type CommandType = 'match_ready' | 'match_begin' | 'match_add_ai' | 'match_remove_player' | 'room_update_settings' | 'game_ready' | 'game_commit_turn' | 'game_refresh_wildlife' | 'game_configure';
export type PendingCommand = SessionPendingCommand<Snapshot, CommandType, Record<string, unknown>>;
export type ServerMessage = Snapshot | RealtimeCommandResult | RealtimeErrorMessage;
export const selfID = (snapshot: Snapshot) => snapshot.type === 'MATCH_SYNC' ? snapshot.playerID : snapshot.playerId;
export const playerName = (id: string, players?: Record<string, Player>) => players?.[id]?.displayName || '旅行者';
const validCards = (cards: Record<string, string>) => !!cards && ANIMALS.every(animal => ['A', 'B', 'C', 'D'].includes(cards[animal]));
const validTile = (tile: Tile) => !!tile && typeof tile.id === 'string' && Array.isArray(tile.habitats) && tile.habitats.length >= 1 && tile.habitats.length <= 2 && tile.habitats.every(habitat => Object.prototype.hasOwnProperty.call(habitatNames, habitat)) && new Set(tile.habitats).size === tile.habitats.length && Array.isArray(tile.wildlife) && tile.wildlife.length >= 1 && tile.wildlife.length <= 3 && tile.wildlife.every(animal => ANIMALS.includes(animal as typeof ANIMALS[number])) && new Set(tile.wildlife).size === tile.wildlife.length;
const validCell = (cell: Cell) => validTile(cell) && Number.isInteger(cell.q) && Number.isInteger(cell.r) && Number.isInteger(cell.rotation) && cell.rotation >= 0 && cell.rotation <= 5 && (!cell.animal || cell.wildlife.includes(cell.animal));
export function parseServerMessage(raw: string): ServerMessage | undefined {
  const envelope = parseRealtimeEnvelope(raw); if (!envelope) return;
  if (envelope.type === 'ERROR' || envelope.type === 'COMMAND_RESULT') return envelope;
  const common = { schemaVersion: envelope.schemaVersion, roomID: envelope.roomID, matchID: envelope.matchID, seq: envelope.seq, phaseVersion: envelope.seq, turnNumber: envelope.seq };
  if (envelope.type === 'MATCH_SYNC') {
    if (envelope.status !== 'match' || envelope.maxPlayers < 1 || envelope.maxPlayers > 4) return;
    const cards = envelope.setup?.cascadia?.cards ?? Object.fromEntries(ANIMALS.map(animal => [animal, 'A']));
    if (!validCards(cards)) return;
    return { ...common, type: 'MATCH_SYNC', status: envelope.status, ownerID: envelope.ownerID, playerID: envelope.playerID, maxPlayers: envelope.maxPlayers, players: envelope.players, playerOrder: envelope.playerOrder, visibility: envelope.visibility as Visibility, cards };
  }
  const view = envelope.view.cascadia; if (!view?.roomData || !view.playerData) return;
  const room = view.roomData;
  if (!['waiting', 'playing', 'end'].includes(room.gameStatus) || !validCards(room.cards) || !Array.isArray(room.playerOrder) || room.playerOrder.length < 1 || room.playerOrder.length > 4 || !Number.isInteger(room.turnNumber)) return;
  if (!Array.isArray(room.marketTiles) || !Array.isArray(room.marketAnimals) || room.gameStatus === 'playing' && (room.marketTiles.length !== 4 || room.marketAnimals.length !== 4)) return;
  if (room.marketTiles.some(tile => !validTile(tile)) || room.marketAnimals.some(animal => !ANIMALS.includes(animal as typeof ANIMALS[number])) || new Set(room.playerOrder).size !== room.playerOrder.length || room.playerOrder.some(id => !room.players[id] || !view.playerData[id]) || room.gameStatus === 'playing' && !room.playerOrder.includes(room.currentPlayer)) return;
  if (Object.values(view.playerData).some(player => !player || !Array.isArray(player.board) || !Number.isInteger(player.nature) || player.nature < 0 || !player.score || player.board.some(cell => !validCell(cell)) || new Set(player.board.map(pointKey)).size !== player.board.length || new Set(player.board.map(cell => cell.id)).size !== player.board.length)) return;
  return { ...view, ...common, type: 'ROOM_SYNC', phaseVersion: room.turnNumber, turnNumber: room.turnNumber };
}
export function confirmsCommand(command: PendingCommand, next: Snapshot) {
  if (next.seq <= command.before.seq) return false;
  if (command.type === 'game_commit_turn' && next.type === 'ROOM_SYNC') return next.roomData.activityLog.some(action => action.kind === 'commit' && action.playerID === next.playerId && action.turnNumber === command.payload.turnNumber);
  if (command.type === 'game_refresh_wildlife' && next.type === 'ROOM_SYNC') return next.roomData.activityLog.length > (command.before.type === 'ROOM_SYNC' ? command.before.roomData.activityLog.length : 0);
  if (command.type === 'match_ready' && next.type === 'MATCH_SYNC') return next.players[next.playerID]?.ready === command.payload.ready;
  if (command.type === 'game_configure' && next.type === 'MATCH_SYNC') return JSON.stringify(next.cards) === JSON.stringify(command.payload.cards);
  if (command.type === 'room_update_settings') return next.visibility === command.payload.visibility;
  if (command.type === 'match_remove_player' && next.type === 'MATCH_SYNC') return !next.players[String(command.payload.playerID)];
  if (command.type === 'match_add_ai' && next.type === 'MATCH_SYNC') return Object.values(next.players).some(player => player.ai && player.seatIndex === command.payload.seatIndex);
  return true;
}
