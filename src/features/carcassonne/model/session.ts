import type { CarcassonneRoomView } from '@/api/generated/game-platform';
import type { SessionPendingCommand, SessionSnapshotBase } from '@/features/game-core/model/session';
import { parseRealtimeEnvelope, type RealtimeCommandResult, type RealtimeErrorMessage } from '@/features/game-core/model/realtime';
import type { Player, Visibility } from './types';
import { TILES } from './catalog';

export interface MatchSnapshot extends SessionSnapshotBase {
  type: 'MATCH_SYNC'; ownerID: string; playerID: string; status: string;
  players: Record<string, Player>; visibility: Visibility; maxPlayers: number; playerOrder: string[];
}
export interface GameSnapshot extends SessionSnapshotBase, CarcassonneRoomView { type: 'ROOM_SYNC' }
export type Snapshot = MatchSnapshot | GameSnapshot;
export type CommandType = 'match_ready' | 'match_begin' | 'match_add_ai' | 'match_remove_player' | 'room_update_settings' | 'game_ready' | 'game_place_tile' | 'game_place_meeple' | 'game_next_turn';
export type PendingCommand = SessionPendingCommand<Snapshot, CommandType, Record<string, unknown>>;
export type ServerMessage = Snapshot | RealtimeCommandResult | RealtimeErrorMessage;
export const selfID = (data: Snapshot) => data.type === 'MATCH_SYNC' ? data.playerID : data.playerId;
export const playerName = (id: string, players?: Record<string, Player>) => players?.[id]?.displayName || `玩家 ${id}`;
export const playerLabel = playerName;

export function parseServerMessage(value: string): ServerMessage | undefined {
  const envelope = parseRealtimeEnvelope(value);
  if (!envelope) return;
  if (envelope.type === 'COMMAND_RESULT' || envelope.type === 'ERROR') return envelope;
  const common = { schemaVersion: envelope.schemaVersion, roomID: envelope.roomID, matchID: envelope.matchID, seq: envelope.seq, phaseVersion: envelope.seq, turnNumber: envelope.seq };
  if (envelope.type === 'MATCH_SYNC') {
    if (envelope.status !== 'match' || envelope.maxPlayers < 2 || envelope.maxPlayers > 5) return;
    return { ...common, type: 'MATCH_SYNC', ownerID: envelope.ownerID, playerID: envelope.playerID, status: envelope.status, players: envelope.players, visibility: envelope.visibility as Visibility, maxPlayers: envelope.maxPlayers, playerOrder: envelope.playerOrder };
  }
  const view = envelope.view.carcassonne;
  if (!view || !view.roomData || !view.playerData || !['waiting', 'place_tile', 'place_meeple', 'turn_result', 'end'].includes(view.roomData.gameStatus)) return;
  const room = view.roomData;
  if (!Array.isArray(room.board) || !Array.isArray(room.claims) || !Array.isArray(room.playerOrder) || room.playerOrder.length < 2 || room.playerOrder.length > 5) return;
  if (room.board.some(tile => !Number.isInteger(tile.x) || !Number.isInteger(tile.y) || !Number.isInteger(tile.rot) || tile.rot < 0 || tile.rot > 3 || !TILES[tile.type])) return;
  if (Object.values(view.playerData).some(player => !player || !Number.isInteger(player.score) || player.score < 0 || !Number.isInteger(player.supply) || player.supply < 0 || player.supply > 7 || !player.breakdown)) return;
  return { ...view, ...common, type: 'ROOM_SYNC', phaseVersion: room.turnNumber, turnNumber: room.turnNumber, roomData: { ...room, legalMoves: room.legalMoves ?? [], claimOptions: room.claimOptions ?? [], awards: room.awards ?? [], activityLog: room.activityLog ?? [] } };
}
