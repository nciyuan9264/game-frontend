import type { HunaoRoomView, HunaoSetup, RoomPlayer } from '@/api/generated/game-platform';
import type { SessionPendingCommand, SessionSnapshotBase } from '@/features/game-core/model/session';
import { parseRealtimeEnvelope, type RealtimeCommandResult, type RealtimeErrorMessage } from '@/features/game-core/model/realtime';
import { athlete } from './catalog';

export interface MatchSnapshot extends SessionSnapshotBase {
  type: 'MATCH_SYNC'; ownerID: string; playerID: string; status: string;
  players: Record<string, RoomPlayer>; playerOrder: string[];
  maxPlayers: number; visibility: 'public' | 'private'; setup?: HunaoSetup;
}
export interface GameSnapshot extends SessionSnapshotBase, HunaoRoomView { type: 'ROOM_SYNC' }
export type Snapshot = MatchSnapshot | GameSnapshot;
export type CommandType = 'match_ready' | 'match_begin' | 'match_add_ai' | 'match_remove_player' | 'room_update_settings' | 'game_ready' | 'game_configure' | 'game_draft_athlete' | 'game_lock_athlete' | 'game_race_action' | 'game_next_race';
export type ServerMessage = Snapshot | RealtimeCommandResult | RealtimeErrorMessage;
export type PendingCommand = SessionPendingCommand<Snapshot, CommandType, Record<string, unknown>>;
export const selfID = (data: Snapshot) => data.type === 'MATCH_SYNC' ? data.playerID : data.playerId;
export const playerName = (id: string, players: Record<string, RoomPlayer>) => players[id]?.displayName || `玩家 ${id}`;
export function parseServerMessage(value: string): ServerMessage | undefined {
  const envelope = parseRealtimeEnvelope(value);
  if (!envelope) return;
  if (envelope.type === 'ERROR' || envelope.type === 'COMMAND_RESULT') return envelope;
  const common = { schemaVersion: envelope.schemaVersion, roomID: envelope.roomID, matchID: envelope.matchID, seq: envelope.seq };
  if (envelope.type === 'MATCH_SYNC') {
    if (envelope.status !== 'match' || !Number.isInteger(envelope.maxPlayers) || envelope.maxPlayers < 3 || envelope.maxPlayers > 6 || !Array.isArray(envelope.playerOrder)) return;
    const setup = envelope.setup?.hunao;
    return { ...common, type: 'MATCH_SYNC', ownerID: envelope.ownerID, playerID: envelope.playerID, status: envelope.status, players: envelope.players, playerOrder: envelope.playerOrder, maxPlayers: envelope.maxPlayers, visibility: envelope.visibility as 'public' | 'private', setup, turnNumber: setup?.turnNumber ?? 0, phaseVersion: setup?.phaseVersion ?? 0 };
  }
  const view = envelope.view.hunao;
  if (!view?.roomData || !view.playerData || !Array.isArray(view.ownTeam) || view.ownTeam.some(id => !athlete(id))) return;
  const d = view.roomData;
  if (!['waiting', 'draft', 'lineup', 'race', 'race-result', 'end'].includes(d.gameStatus) || !Array.isArray(d.playerOrder) || d.playerOrder.length < 3 || d.playerOrder.length > 6 || !Number.isInteger(d.turnNumber) || !Number.isInteger(d.phaseVersion) || !Number.isInteger(d.lap) || d.lap < 0 || d.lap > 3) return;
  if (!Array.isArray(d.pool) || d.pool.some(id => !athlete(id)) || d.playerOrder.some(id => !d.players[id] || !view.playerData[id] || !Number.isInteger(view.playerData[id].score) || view.playerData[id].score < 0)) return;
  if (d.race && (!Array.isArray(d.race.racers) || d.race.racers.length !== d.playerOrder.length || d.race.racers.some(r => !athlete(r.id) || !Number.isInteger(r.pos) || r.pos < 0 || r.pos > 30))) return;
  if (d.race?.pending && (!Array.isArray(d.race.pending.options) || !Number.isInteger(d.race.pending.key) || d.race.pending.actor < 0 || d.race.pending.actor >= d.playerOrder.length)) return;
  if (d.gameStatus === 'end' && !view.result) return;
  return { ...common, ...view, type: 'ROOM_SYNC', turnNumber: d.turnNumber, phaseVersion: d.phaseVersion, roomData: { ...d, activityLog: d.activityLog ?? [] } };
}
export function confirmsCommand(command: PendingCommand, next: Snapshot) {
  if (next.seq <= command.before.seq) return false;
  if (!command.type.startsWith('game_') || command.type === 'game_ready') return true;
  if (command.type === 'game_configure') return next.type === 'MATCH_SYNC' && next.phaseVersion > command.before.phaseVersion;
  if (next.type !== 'ROOM_SYNC') return false;
  if (command.type === 'game_lock_athlete') return next.ownLineup === command.payload.athleteID || next.roomData.gameStatus !== 'lineup';
  if (command.type === 'game_next_race') return next.playerData[next.playerId]?.nextReady || next.roomData.gameStatus !== 'race-result';
  return next.phaseVersion > command.before.phaseVersion;
}
