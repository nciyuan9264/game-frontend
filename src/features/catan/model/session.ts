import type { CatanRoomView } from '@/api/generated/game-platform';
import type { SessionPendingCommand, SessionSnapshotBase } from '@/features/game-core/model/session';
import { parseRealtimeEnvelope, type RealtimeCommandResult, type RealtimeErrorMessage } from '@/features/game-core/model/realtime';
import type { Player, Visibility } from './types';
export interface MatchSnapshot extends SessionSnapshotBase { type: 'MATCH_SYNC'; ownerID: string; playerID: string; status: string; players: Record<string, Player>; visibility: Visibility; maxPlayers: number; playerOrder: string[] }
export interface GameSnapshot extends SessionSnapshotBase, CatanRoomView { type: 'ROOM_SYNC' }
export type Snapshot = MatchSnapshot | GameSnapshot;
export type CommandType = 'match_ready' | 'match_begin' | 'match_add_ai' | 'match_remove_player' | 'room_update_settings' | 'game_ready' | 'game_roll_dice' | 'game_build' | 'game_buy_development' | 'game_bank_trade' | 'game_offer_trade' | 'game_respond_trade' | 'game_confirm_trade' | 'game_cancel_trade' | 'game_discard' | 'game_move_robber' | 'game_steal' | 'game_play_development' | 'game_end_turn';
export type PendingCommand = SessionPendingCommand<Snapshot, CommandType, Record<string, unknown>>;
export type ServerMessage = Snapshot | RealtimeCommandResult | RealtimeErrorMessage;
export const selfID = (data: Snapshot) => data.type === 'MATCH_SYNC' ? data.playerID : data.playerId;
export const playerName = (id: string, players?: Record<string, Player>) => players?.[id]?.displayName || `玩家 ${id}`;
const vector = (value: unknown) => Array.isArray(value) && value.length === 5 && value.every(n => Number.isInteger(n) && n >= 0);
export function parseServerMessage(value: string): ServerMessage | undefined {
  const envelope = parseRealtimeEnvelope(value);
  if (!envelope) return;
  if (envelope.type === 'COMMAND_RESULT' || envelope.type === 'ERROR') return envelope;
  const common = { schemaVersion: envelope.schemaVersion, roomID: envelope.roomID, matchID: envelope.matchID, seq: envelope.seq, phaseVersion: envelope.seq, turnNumber: envelope.seq };
  if (envelope.type === 'MATCH_SYNC') {
    if (envelope.status !== 'match' || envelope.maxPlayers < 3 || envelope.maxPlayers > 4) return;
    return { ...common, type: 'MATCH_SYNC', ownerID: envelope.ownerID, playerID: envelope.playerID, status: envelope.status, players: envelope.players, visibility: envelope.visibility as Visibility, maxPlayers: envelope.maxPlayers, playerOrder: envelope.playerOrder };
  }
  const view = envelope.view.catan;
  if (!view?.roomData || !view.self || !view.playerData) return;
  const d = view.roomData;
  if (!['waiting', 'setup_settlement', 'setup_road', 'roll', 'action', 'discard', 'robber', 'steal', 'free_roads', 'end'].includes(d.gameStatus)) return;
  if (!Array.isArray(d.playerOrder) || d.playerOrder.length < 3 || d.playerOrder.length > 4 || !d.board || d.board.tiles?.length !== 19 || d.board.vertices?.length !== 54 || d.board.edges?.length !== 72) return;
  if (!vector(view.self.resources) || !vector(view.self.development) || !vector(view.self.newDevelopment) || !vector(d.bank)) return;
  return { ...common, ...view, type: 'ROOM_SYNC', roomData: { ...d, legalBuilds: d.legalBuilds ?? [], victims: d.victims ?? [], discards: d.discards ?? {}, activityLog: d.activityLog ?? [] } };
}
