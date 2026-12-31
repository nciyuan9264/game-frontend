import { useCallback } from 'react';
import { gameWsUrl } from '@/const/env';
import { useAuthoritativeSession } from '@/features/game-core/hooks/useAuthoritativeSession';
import { useGameConnection } from '@/features/game-core/hooks/useGameConnection';
import { createClientCommand, createGameWebSocketURL } from '@/features/game-core/model/realtime';
import { confirmsCommand, parseServerMessage, type CommandType, type ServerMessage, type Snapshot } from '../model/session';
const useConnection = (url: string, receive: (message: ServerMessage, epoch: number) => void) => useGameConnection(url, receive, parseServerMessage);
const createEmptyPayload = () => ({});
const getWaitingKey = (snapshot: Snapshot | undefined, epoch: number) => snapshot?.type === 'ROOM_SYNC' && snapshot.roomData.gameStatus === 'waiting' ? `${snapshot.roomID}:${snapshot.seq}:${epoch}` : '';
const createCommand = (matchID: string, commandID: string, type: CommandType, payload: Record<string, unknown>) => createClientCommand('hunao', matchID, commandID, type, payload);
export function useHunaoSession(roomID: string, matchID: string, onMatchChanged?: (matchID: string) => void) {
  const session = useAuthoritativeSession<Snapshot, ServerMessage, CommandType, Record<string, unknown>, ReturnType<typeof useConnection>>({ roomID, url: createGameWebSocketURL(gameWsUrl, roomID, matchID), useConnection, confirmsCommand, createEmptyPayload, getWaitingKey, readyCommand: 'game_ready', createCommand, onMatchChanged });
  const { submit: originalSubmit, snapshot } = session;
  const submit = useCallback((type: CommandType, payload: Record<string, unknown> = {}) => originalSubmit(type, type.startsWith('game_') && type !== 'game_ready' && snapshot ? { ...payload, turnNumber: snapshot.turnNumber, phaseVersion: snapshot.phaseVersion } : payload), [originalSubmit, snapshot]);
  return { ...session, submit };
}
export type HunaoSession = ReturnType<typeof useHunaoSession>;
