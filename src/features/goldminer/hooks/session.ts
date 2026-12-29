import { useCallback } from 'react';
import { gameWsUrl } from '@/const/env';
import { useAuthoritativeSession } from '@/features/game-core/hooks/useAuthoritativeSession';
import { useGameConnection } from '@/features/game-core/hooks/useGameConnection';
import { createClientCommand, createGameWebSocketURL } from '@/features/game-core/model/realtime';
import type { SessionPendingCommand } from '@/features/game-core/model/session';
import { parseServerMessage, type Snapshot, type ServerMessage, type CommandType } from '../model/session';
const connection = (url: string, receive: (m: ServerMessage, e: number) => void) => useGameConnection(url, receive, parseServerMessage);
// Only the explicit command ack confirms an intent; other miners also advance seq.
const confirms = (_c: SessionPendingCommand<Snapshot, CommandType, Record<string, unknown>>, _s: Snapshot) => false;
const empty = () => ({});
const waiting = (s: Snapshot | undefined, e: number) => s?.type === 'ROOM_SYNC' && s.roomData.gameStatus === 'waiting' ? `${s.matchID}:${e}` : '';
const command = (matchID: string, id: string, type: CommandType, payload: Record<string, unknown>) => createClientCommand('goldminer', matchID, id, type, payload);
export function useGoldMinerSession(roomID: string, matchID: string, onMatchChanged?: (id: string) => void) {
    const s = useAuthoritativeSession<Snapshot, ServerMessage, CommandType, Record<string, unknown>, ReturnType<typeof connection>>({ roomID, url: createGameWebSocketURL(gameWsUrl, roomID, matchID), useConnection: connection, confirmsCommand: confirms, createEmptyPayload: empty, getWaitingKey: waiting, readyCommand: 'game_ready', createCommand: command, onMatchChanged });
    const original = s.submit;
    const snapshot = s.snapshot;
    const submit = useCallback((type: CommandType, payload: Record<string, unknown> = {}) => original(type, snapshot?.type === 'ROOM_SYNC' && ['game_drop', 'game_dynamite', 'game_buy', 'game_shop_ready'].includes(type) ? { ...payload, round: snapshot.roomData.round } : payload), [original, snapshot]);
    return { ...s, submit };
}
export type MinerSession = ReturnType<typeof useGoldMinerSession>;
