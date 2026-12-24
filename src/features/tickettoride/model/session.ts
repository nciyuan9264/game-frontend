import type { TicketToRideRoomView } from '@/api/generated/game-platform';
import type { SessionPendingCommand, SessionSnapshotBase } from '@/features/game-core/model/session';
import { parseRealtimeEnvelope, type RealtimeCommandResult, type RealtimeErrorMessage } from '@/features/game-core/model/realtime';
import { ROUTE, COLORS } from './catalog';
import type { Player, Visibility } from './types';
export interface MatchSnapshot extends SessionSnapshotBase { type: 'MATCH_SYNC'; ownerID: string; playerID: string; status: string; players: Record<string, Player>; visibility: Visibility; maxPlayers: number; playerOrder: string[] }
export interface GameSnapshot extends SessionSnapshotBase, TicketToRideRoomView { type: 'ROOM_SYNC' }
export type Snapshot = MatchSnapshot | GameSnapshot;
export type CommandType = 'match_ready' | 'match_begin' | 'match_add_ai' | 'match_remove_player' | 'room_update_settings' | 'game_ready' | 'game_draw_train' | 'game_claim_route' | 'game_draw_tickets' | 'game_keep_tickets' | 'game_pass';
export type PendingCommand = SessionPendingCommand<Snapshot, CommandType, Record<string, unknown>>;
export type ServerMessage = Snapshot | RealtimeCommandResult | RealtimeErrorMessage;
export const selfID = (data: Snapshot) => data.type === 'MATCH_SYNC' ? data.playerID : data.playerId;
export const playerName = (id: string, players?: Record<string, Player>) => players?.[id]?.displayName || `玩家 ${id}`;
export function parseServerMessage(value: string): ServerMessage | undefined {
 const e = parseRealtimeEnvelope(value); if (!e) return;
 if (e.type === 'COMMAND_RESULT' || e.type === 'ERROR') return e;
 const common = { schemaVersion: e.schemaVersion, roomID: e.roomID, matchID: e.matchID, seq: e.seq, turnNumber: e.seq, phaseVersion: e.seq };
 if (e.type === 'MATCH_SYNC') { if (e.status !== 'match' || e.maxPlayers < 2 || e.maxPlayers > 5) return; return { ...common, type: 'MATCH_SYNC', ownerID: e.ownerID, playerID: e.playerID, status: e.status, players: e.players, visibility: e.visibility as Visibility, maxPlayers: e.maxPlayers, playerOrder: e.playerOrder }; }
 const v = e.view.tickettoride; if (!v?.roomData || !v.self || !v.playerData) return;
 const d = v.roomData;
 if (!['waiting','initial_tickets','turn','draw','tickets','end'].includes(d.gameStatus) || !Array.isArray(d.playerOrder) || d.playerOrder.length < 2 || d.playerOrder.length > 5 || !Array.isArray(d.market) || d.market.length > 5 || d.market.some(c => !Number.isInteger(c) || c < 0 || c >= COLORS.length) || !Array.isArray(v.self.hand) || v.self.hand.length !== 9 || v.self.hand.some(c => !Number.isInteger(c) || c < 0) || !d.claims || Object.keys(d.claims).some(id => !ROUTE[id]) || !Number.isInteger(d.turnNumber) || !Number.isInteger(d.phaseVersion)) return;
 return { ...v, ...common, type: 'ROOM_SYNC', roomData: { ...d, activityLog: d.activityLog ?? [] }, self: { ...v.self, tickets: v.self.tickets ?? [], pendingTickets: v.self.pendingTickets ?? [], legalRoutes: v.self.legalRoutes ?? [] } };
}
