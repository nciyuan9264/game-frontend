import type { SevenWondersRoomView } from '@/api/generated/game-platform';
import type { SessionPendingCommand, SessionSnapshotBase } from '@/features/game-core/model/session';
import { parseRealtimeEnvelope, type RealtimeCommandResult, type RealtimeErrorMessage } from '@/features/game-core/model/realtime';
import type { Player, Visibility } from './types';
export interface MatchSnapshot extends SessionSnapshotBase { type: 'MATCH_SYNC'; ownerID: string; playerID: string; status: string; players: Record<string, Player>; visibility: Visibility; maxPlayers: number; playerOrder: string[] }
export interface GameSnapshot extends SessionSnapshotBase, SevenWondersRoomView { type: 'ROOM_SYNC' }
export type Snapshot = MatchSnapshot | GameSnapshot;
export type CommandType = 'match_ready' | 'match_begin' | 'match_add_ai' | 'match_remove_player' | 'room_update_settings' | 'game_ready' | 'game_draft_wonder' | 'game_play_building' | 'game_choose_progress' | 'game_choose_starter' | 'game_resolve_wonder';
export type PendingCommand = SessionPendingCommand<Snapshot, CommandType, Record<string, unknown>>;
export type ServerMessage = Snapshot | RealtimeCommandResult | RealtimeErrorMessage;
export const selfID = (data: Snapshot) => data.type === 'MATCH_SYNC' ? data.playerID : data.playerId;
export const playerName = (id: string, players?: Record<string, Player>) => players?.[id]?.displayName || `玩家 ${id}`;
export const playerLabel = playerName;
export function parseServerMessage(value: string): ServerMessage | undefined {
 const e = parseRealtimeEnvelope(value); if (!e) return;
 if (e.type === 'COMMAND_RESULT' || e.type === 'ERROR') return e;
 const common = { schemaVersion: e.schemaVersion, roomID: e.roomID, matchID: e.matchID, seq: e.seq, phaseVersion: e.seq, turnNumber: e.seq };
 if (e.type === 'MATCH_SYNC') { if (e.status !== 'match' || e.maxPlayers !== 2 || !Array.isArray(e.playerOrder)) return; return { ...common, type: 'MATCH_SYNC', ownerID: e.ownerID, playerID: e.playerID, status: e.status, players: e.players, visibility: e.visibility as Visibility, maxPlayers: 2, playerOrder: e.playerOrder }; }
 const view = e.view.sevenwonders; if (!view?.roomData || !view.playerData) return;
 const r = view.roomData;
 if (!['waiting','draft_wonders','playing','choose_progress','resolve_wonder','choose_starter','end'].includes(r.gameStatus) || !Array.isArray(r.playerOrder) || r.playerOrder.length !== 2 || !Array.isArray(r.board) || !Number.isInteger(r.turnNumber) || !Number.isInteger(r.military) || Math.abs(r.military) > 9 || !Number.isInteger(r.age) || r.age < 0 || r.age > 3) return;
 if (r.board.some(slot => !Number.isInteger(slot.index) || !Number.isInteger(slot.x) || typeof slot.faceUp !== 'boolean' || typeof slot.removed !== 'boolean' || !Array.isArray(slot.covers))) return;
 if (Object.values(view.playerData).some(b => !b || !Number.isInteger(b.coins) || b.coins < 0 || !Array.isArray(b.cards) || !Array.isArray(b.wonders) || !Array.isArray(b.tokens) || !Array.isArray(b.production) || b.production.length !== 5 || !b.breakdown)) return;
 return { ...view, ...common, type: 'ROOM_SYNC', phaseVersion: r.turnNumber, turnNumber: r.turnNumber, roomData: { ...r, legalMoves: r.legalMoves ?? [], pendingOptions: r.pendingOptions ?? [], draftPool: r.draftPool ?? [], progressTokens: r.progressTokens ?? [], discard: r.discard ?? [], activityLog: r.activityLog ?? [], militaryPenalties: r.militaryPenalties ?? [] } };
}
