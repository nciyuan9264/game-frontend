import type { YahtzeeRoomView } from '@/api/generated/game-platform';
import type { SessionPendingCommand, SessionSnapshotBase } from '@/features/game-core/model/session';
import { parseRealtimeEnvelope, type RealtimeCommandResult, type RealtimeErrorMessage } from '@/features/game-core/model/realtime';
import { categories, type Player, type Visibility } from './types';

export interface MatchSnapshot extends SessionSnapshotBase {
  type: 'MATCH_SYNC'; ownerID: string; playerID: string; status: string;
  players: Record<string, Player>; visibility: Visibility; maxPlayers: number; playerOrder: string[];
}
export interface GameSnapshot extends SessionSnapshotBase, YahtzeeRoomView { type: 'ROOM_SYNC' }
export type Snapshot = MatchSnapshot | GameSnapshot;
export type CommandType = 'match_ready' | 'match_begin' | 'match_add_ai' | 'match_remove_player' | 'room_update_settings' | 'game_ready' | 'game_roll_dice' | 'game_hold_die' | 'game_score';
export type PendingCommand = SessionPendingCommand<Snapshot, CommandType, Record<string, unknown>>;
export type ServerMessage = Snapshot | RealtimeCommandResult | RealtimeErrorMessage;
export const selfID = (data: Snapshot) => data.type === 'MATCH_SYNC' ? data.playerID : data.playerId;
export const playerName = (id: string, players?: Record<string, Player>) => players?.[id]?.displayName || `玩家 ${id}`;
const knownCategories = new Set<string>(categories.map(c => c.id));
export function parseServerMessage(value: string): ServerMessage | undefined {
  const envelope = parseRealtimeEnvelope(value);
  if (!envelope) return;
  if (envelope.type === 'COMMAND_RESULT' || envelope.type === 'ERROR') return envelope;
  const common = { schemaVersion: envelope.schemaVersion, roomID: envelope.roomID, matchID: envelope.matchID, seq: envelope.seq, phaseVersion: envelope.seq, turnNumber: envelope.seq };
  if (envelope.type === 'MATCH_SYNC') {
    if (envelope.status !== 'match' || !Number.isInteger(envelope.maxPlayers) || envelope.maxPlayers < 1 || envelope.maxPlayers > 4 || !Array.isArray(envelope.playerOrder)) return;
    return { ...common, type: 'MATCH_SYNC', ownerID: envelope.ownerID, playerID: envelope.playerID, status: envelope.status, players: envelope.players, visibility: envelope.visibility as Visibility, maxPlayers: envelope.maxPlayers, playerOrder: envelope.playerOrder };
  }
  const view = envelope.view.yahtzee;
  if (!view?.roomData || !view.playerData) return;
  const d = view.roomData;
  if (!['waiting', 'play', 'end'].includes(d.gameStatus) || !Array.isArray(d.playerOrder) || d.playerOrder.length < 1 || d.playerOrder.length > 4 || !d.players || !Array.isArray(d.dice) || d.dice.length !== 5 || !Array.isArray(d.held) || d.held.length !== 5 || !d.held.every(h => typeof h === 'boolean') || !Number.isInteger(d.rollCount) || d.rollCount < 0 || d.rollCount > 3 || !d.dice.every(n => Number.isInteger(n) && n >= (d.rollCount === 0 ? 0 : 1) && n <= (d.rollCount === 0 ? 0 : 6))) return;
  if (!Number.isInteger(d.turnNumber) || !Number.isInteger(d.phaseVersion) || !Array.isArray(d.scoreOptions) || d.scoreOptions.some(o => !knownCategories.has(o.category) || !Number.isInteger(o.score) || o.score < 0)) return;
  if (d.playerOrder.some(id => {
    const player = view.playerData[id];
    return !d.players[id] || !player?.scores || !player.summary
      || Object.entries(player.scores).some(([key, score]) => !knownCategories.has(key) || !Number.isInteger(score) || score < 0)
      || ['upper', 'upperBonus', 'lower', 'yahtzeeBonus', 'total', 'filled'].some(key => {
        const value = player.summary[key as keyof typeof player.summary];
        return !Number.isInteger(value) || value < 0;
      });
  })) return;
  if (view.result && (!Array.isArray(view.result.winnerIDs) || !view.result.ranks || !view.result.breakdown || d.playerOrder.some(id => !view.result!.breakdown[id] || !Number.isInteger(view.result!.ranks[id])))) return;
  if (d.gameStatus === 'end' && !view.result) return;
  return { ...common, ...view, type: 'ROOM_SYNC', turnNumber: d.turnNumber, phaseVersion: d.phaseVersion, roomData: { ...d, activityLog: d.activityLog ?? [] } };
}
