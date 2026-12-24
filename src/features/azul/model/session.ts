import type { AzulRoomView } from '@/api/generated/game-platform';
import type { SessionPendingCommand, SessionSnapshotBase } from '@/features/game-core/model/session';
import { parseRealtimeEnvelope, type RealtimeCommandResult, type RealtimeErrorMessage } from '@/features/game-core/model/realtime';
import type { Player, Visibility } from './types';

export interface MatchSnapshot extends SessionSnapshotBase {
  type: 'MATCH_SYNC'; ownerID: string; playerID: string; status: string;
  players: Record<string, Player>; visibility: Visibility; maxPlayers: number; playerOrder: string[];
}
export interface GameSnapshot extends SessionSnapshotBase, AzulRoomView { type: 'ROOM_SYNC' }
export type Snapshot = MatchSnapshot | GameSnapshot;
export type CommandType = 'match_ready' | 'match_begin' | 'match_add_ai' | 'match_remove_player' | 'room_update_settings' | 'game_ready' | 'game_take_tiles' | 'game_next_round';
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
    if (envelope.status !== 'match' || envelope.maxPlayers < 2 || envelope.maxPlayers > 4) return;
    return { ...common, type: 'MATCH_SYNC', ownerID: envelope.ownerID, playerID: envelope.playerID, status: envelope.status, players: envelope.players, visibility: envelope.visibility as Visibility, maxPlayers: envelope.maxPlayers, playerOrder: envelope.playerOrder };
  }
  const view = envelope.view.azul;
  if (!view || !view.roomData || !view.playerData || !['waiting', 'drafting', 'round_result', 'end'].includes(view.roomData.gameStatus)) return;
  if (!Array.isArray(view.roomData.factories) || !Array.isArray(view.roomData.playerOrder) || view.roomData.playerOrder.length < 2 || view.roomData.playerOrder.length > 4) return;
  if (Object.values(view.playerData).some(board => !board || !Array.isArray(board.wall) || board.wall.length !== 5 || board.wall.some(row => row.length !== 5) || board.lines?.length !== 5 || !Array.isArray(board.floor))) return;
  return { ...common, ...view, type: 'ROOM_SYNC', roomData: { ...view.roomData, center: view.roomData.center ?? [], legalMoves: view.roomData.legalMoves ?? [], roundResults: view.roomData.roundResults ?? {}, activityLog: view.roomData.activityLog ?? [] } };
}
