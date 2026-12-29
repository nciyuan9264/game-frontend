import type { GoldMinerRoomView, GoldMinerSetup, RoomPlayer } from '@/api/generated/game-platform';
import type { SessionSnapshotBase } from '@/features/game-core/model/session';
import { parseRealtimeEnvelope, type RealtimeCommandResult, type RealtimeErrorMessage } from '@/features/game-core/model/realtime';
export interface MatchSnapshot extends SessionSnapshotBase {
    type: 'MATCH_SYNC';
    ownerID: string;
    playerID: string;
    status: string;
    players: Record<string, RoomPlayer>;
    visibility: 'public' | 'private';
    maxPlayers: number;
    playerOrder: string[];
    setup?: {
        goldminer?: GoldMinerSetup;
    };
}
export interface GameSnapshot extends SessionSnapshotBase, GoldMinerRoomView {
    type: 'ROOM_SYNC';
}
export type Snapshot = MatchSnapshot | GameSnapshot;
export type CommandType = 'match_ready' | 'match_begin' | 'match_add_ai' | 'match_remove_player' | 'room_update_settings' | 'game_ready' | 'game_configure' | 'game_drop' | 'game_dynamite' | 'game_buy' | 'game_shop_ready';
export type ServerMessage = Snapshot | RealtimeCommandResult | RealtimeErrorMessage;
export const nameOf = (id: string, players: Record<string, RoomPlayer>) => players[id]?.displayName || '矿友';
export function parseServerMessage(text: string): ServerMessage | undefined {
    const e = parseRealtimeEnvelope(text);
    if (!e)
        return;
    if (e.type === 'ERROR' || e.type === 'COMMAND_RESULT')
        return e;
    const base = { schemaVersion: e.schemaVersion, roomID: e.roomID, matchID: e.matchID, seq: e.seq, phaseVersion: e.seq, turnNumber: 0 };
    if (e.type === 'MATCH_SYNC') {
        if (e.status !== 'match' || !Number.isInteger(e.maxPlayers) || e.maxPlayers < 1 || e.maxPlayers > 8 || !Array.isArray(e.playerOrder))
            return;
        return { ...e, ...base, type: 'MATCH_SYNC', visibility: e.visibility as 'public' | 'private' };
    }
    const v = e.view.goldminer;
    if (!v?.roomData)
        return;
    const d = v.roomData;
    if (!['waiting', 'play', 'shop', 'end'].includes(d.gameStatus) || !['cooperative', 'competitive'].includes(d.mode) || !Number.isInteger(d.round) || d.round < 0 || d.round > 8 || !Array.isArray(d.playerOrder) || d.playerOrder.length < 1 || d.playerOrder.length > 8 || !Array.isArray(d.minerals) || !d.miners || !d.players || !Number.isFinite(Date.parse(d.serverTime)))
        return;
    if (d.playerOrder.some(id => !d.players[id] || !d.miners[id] || !Number.isInteger(d.miners[id].money) || d.miners[id].money < 0 || !['swing', 'extend', 'return'].includes(d.miners[id].hook?.phase) || !Number.isFinite(d.miners[id].hook.length) || d.miners[id].hook.length < 0))
        return;
    if (d.minerals.some(m => !Number.isInteger(m.id) || !Number.isFinite(m.x) || !Number.isFinite(m.y) || !Number.isFinite(m.radius) || m.radius <= 0))
        return;
    if (!d.miners[v.playerId] || d.gameStatus === 'end' && !v.result)
        return;
    return { ...base, ...v, type: 'ROOM_SYNC', turnNumber: d.round, phaseVersion: d.phaseVersion };
}
