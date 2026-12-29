import { useCallback, useEffect, useState } from 'react';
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
    const [release, setRelease] = useState<{ startedAt: number; round: number; epoch: number; idleAt: string }>();
    const awaitingDropView = !!release && snapshot?.type === 'ROOM_SYNC'
        && snapshot.roomData.round === release.round && snapshot.roomData.gameStatus === 'play'
        && !snapshot.roomData.miners[snapshot.playerId].eliminated
        && snapshot.roomData.miners[snapshot.playerId].hook.phase === 'swing'
        && String(snapshot.roomData.miners[snapshot.playerId].hook.idleAt) === release.idleAt
        && s.connection.status === 'connected' && s.connection.epoch.current === release.epoch && !s.feedback;
    useEffect(() => { if (release && !awaitingDropView) setRelease(undefined); }, [release, awaitingDropView]);
    useEffect(() => {
        if (!release || !awaitingDropView || s.pending) return;
        const timer = window.setTimeout(() => {
            setRelease(undefined);
            s.setFeedback('状态同步超时，正在重新连接矿场');
            s.connection.retry();
        }, Math.max(0, 12000 - (performance.now() - release.startedAt)));
        return () => window.clearTimeout(timer);
    }, [release, awaitingDropView, s.pending, s.setFeedback, s.connection.retry]);
    const submit = useCallback((type: CommandType, payload: Record<string, unknown> = {}) => {
        if (type === 'game_drop' && awaitingDropView) return false;
        const sent = original(type, snapshot?.type === 'ROOM_SYNC' && ['game_drop', 'game_dynamite', 'game_buy', 'game_shop_ready'].includes(type) ? { ...payload, round: snapshot.roomData.round } : payload);
        if (sent && type === 'game_drop' && snapshot?.type === 'ROOM_SYNC'
            && snapshot.roomData.gameStatus === 'play' && !snapshot.roomData.miners[snapshot.playerId].eliminated
            && snapshot.roomData.miners[snapshot.playerId].hook.phase === 'swing') {
            setRelease({ startedAt: performance.now(), round: snapshot.roomData.round, epoch: s.connection.epoch.current,
                idleAt: String(snapshot.roomData.miners[snapshot.playerId].hook.idleAt) });
        }
        return sent;
    }, [original, snapshot, s.connection.epoch, awaitingDropView]);
    return { ...s, submit, awaitingDropView };
}
export type MinerSession = ReturnType<typeof useGoldMinerSession>;
