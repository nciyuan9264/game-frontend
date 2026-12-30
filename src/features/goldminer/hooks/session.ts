import { useCallback, useEffect, useState } from 'react';
import { gameWsUrl } from '@/const/env';
import { useAuthoritativeSession } from '@/features/game-core/hooks/useAuthoritativeSession';
import { useGameConnection } from '@/features/game-core/hooks/useGameConnection';
import { createClientCommand, createGameWebSocketURL } from '@/features/game-core/model/realtime';
import type { SessionPendingCommand } from '@/features/game-core/model/session';
import { parseServerMessage, type Snapshot, type ServerMessage, type CommandType } from '../model/session';
const connection = (url: string, receive: (m: ServerMessage, e: number) => void) => useGameConnection(url, receive, parseServerMessage);
// A newer event from this miner can confirm before the ack; seq alone cannot.
const confirms = (c: SessionPendingCommand<Snapshot, CommandType, Record<string, unknown>>, s: Snapshot) => {
    if (c.before.type !== 'ROOM_SYNC' || s.type !== 'ROOM_SYNC'
        || c.before.roomData.round !== s.roomData.round) return false;
    const before = c.before;
    const kind = ({ game_drop: 'drop', game_dynamite: 'dynamite', game_buy: 'purchase' } as Partial<Record<CommandType, string>>)[c.type];
    if (kind) return s.roomData.activityLog.some(event => event.playerID === before.playerId
        && event.round === s.roomData.round && event.kind === kind
        && event.id > (before.roomData.activityLog.at(-1)?.id ?? 0));
    return c.type === 'game_shop_ready' && s.roomData.miners[before.playerId].shopReady;
};
const empty = () => ({});
const waiting = (s: Snapshot | undefined, e: number) => s?.type === 'ROOM_SYNC' && s.roomData.gameStatus === 'waiting' ? `${s.matchID}:${e}` : '';
const command = (matchID: string, id: string, type: CommandType, payload: Record<string, unknown>) => createClientCommand('goldminer', matchID, id, type, payload);
export function useGoldMinerSession(roomID: string, matchID: string, onMatchChanged?: (id: string) => void) {
    const s = useAuthoritativeSession<Snapshot, ServerMessage, CommandType, Record<string, unknown>, ReturnType<typeof connection>>({ roomID, url: createGameWebSocketURL(gameWsUrl, roomID, matchID), useConnection: connection, confirmsCommand: confirms, createEmptyPayload: empty, getWaitingKey: waiting, readyCommand: 'game_ready', createCommand: command, onMatchChanged });
    const original = s.submit;
    const snapshot = s.snapshot;
    const [release, setRelease] = useState<{ startedAt: number; round: number; epoch: number; idleAt: string; lastEventID: number }>();
    const awaitingDropView = !!release && snapshot?.type === 'ROOM_SYNC'
        && snapshot.roomData.round === release.round && snapshot.roomData.gameStatus === 'play'
        && !snapshot.roomData.miners[snapshot.playerId].eliminated
        && snapshot.roomData.miners[snapshot.playerId].hook.phase === 'swing'
        && String(snapshot.roomData.miners[snapshot.playerId].hook.idleAt) === release.idleAt
        && !snapshot.roomData.activityLog.some(event => event.kind === 'drop' && event.playerID === snapshot.playerId && event.id > release.lastEventID)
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
                idleAt: String(snapshot.roomData.miners[snapshot.playerId].hook.idleAt), lastEventID: snapshot.roomData.activityLog.at(-1)?.id ?? 0 });
        }
        return sent;
    }, [original, snapshot, s.connection.epoch, awaitingDropView]);
    return { ...s, submit, awaitingDropView };
}
export type MinerSession = ReturnType<typeof useGoldMinerSession>;
