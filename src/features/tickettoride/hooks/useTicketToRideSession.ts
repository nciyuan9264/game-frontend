import { useCallback } from 'react';
import { gameWsUrl } from '@/const/env';
import { useAuthoritativeSession } from '@/features/game-core/hooks/useAuthoritativeSession';
import { useGameConnection } from '@/features/game-core/hooks/useGameConnection';
import {
  createClientCommand,
  createGameWebSocketURL,
} from '@/features/game-core/model/realtime';
import { confirmsCommand } from '../model/selectors';
import {
  parseServerMessage,
  type CommandType,
  type ServerMessage,
  type Snapshot,
} from '../model/session';

const createEmptyPayload = () => ({});
const getWaitingKey = (snapshot: Snapshot | undefined, epoch: number) =>
  snapshot?.type === 'ROOM_SYNC'
    && snapshot.roomData.gameStatus === 'waiting'
    ? `${snapshot.roomID}:${snapshot.seq}:${epoch}`
    : '';
const useConnection = (
  url: string,
  receive: (message: ServerMessage, epoch: number) => void,
) => useGameConnection(url, receive, parseServerMessage);
const createCommand = (
  matchID: string,
  commandID: string,
  type: CommandType,
  payload: Record<string, unknown>,
) => createClientCommand('tickettoride', matchID, commandID, type, payload);

export function useTicketToRideSession(
  roomID: string,
  matchID: string,
  onMatchChanged?: (matchID: string) => void,
) {
  const session = useAuthoritativeSession<
    Snapshot,
    ServerMessage,
    CommandType,
    Record<string, unknown>,
    ReturnType<typeof useConnection>
  >({
    roomID,
    url: createGameWebSocketURL(gameWsUrl, roomID, matchID),
    useConnection,
    confirmsCommand,
    createEmptyPayload,
    getWaitingKey,
    readyCommand: 'game_ready',
    createCommand,
    onMatchChanged,
  });
  const originalSubmit = session.submit;
  const snapshot = session.snapshot;
  const submit = useCallback((type: CommandType, payload: Record<string, unknown> = {}) => originalSubmit(type, type.startsWith('game_') && type !== 'game_ready' && snapshot?.type === 'ROOM_SYNC' ? { ...payload, turnNumber: snapshot.roomData.turnNumber, phaseVersion: snapshot.roomData.phaseVersion } : payload), [originalSubmit, snapshot]);
  return { ...session, submit };
}

export type TicketToRideSession = ReturnType<typeof useTicketToRideSession>;
