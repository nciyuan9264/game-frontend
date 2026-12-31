import { gameWsUrl } from '@/const/env';
import { useAuthoritativeSession } from '@/features/game-core/hooks/useAuthoritativeSession';
import { useGameConnection } from '@/features/game-core/hooks/useGameConnection';
import { createClientCommand, createGameWebSocketURL } from '@/features/game-core/model/realtime';
import { confirmsCommand, parseServerMessage, type CommandType, type ServerMessage, type Snapshot } from '../model/session';
const empty = () => ({});
const waitingKey = (snapshot: Snapshot | undefined, epoch: number) => snapshot?.type === 'ROOM_SYNC' && snapshot.roomData.gameStatus === 'waiting' ? `${snapshot.roomID}:${snapshot.seq}:${epoch}` : '';
const useConnection = (url: string, receive: (message: ServerMessage, epoch: number) => void) => useGameConnection(url, receive, parseServerMessage);
const createCommand = (matchID: string, commandID: string, type: CommandType, payload: Record<string, unknown>) => createClientCommand('cascadia', matchID, commandID, type, payload);
export function useCascadiaSession(roomID: string, matchID: string, onMatchChanged?: (id: string) => void) {
  return useAuthoritativeSession<Snapshot, ServerMessage, CommandType, Record<string, unknown>, ReturnType<typeof useConnection>>({ roomID, url: createGameWebSocketURL(gameWsUrl, roomID, matchID), useConnection, confirmsCommand, createCommand, createEmptyPayload: empty, getWaitingKey: waitingKey, readyCommand: 'game_ready', onMatchChanged });
}
export type CascadiaSession = ReturnType<typeof useCascadiaSession>;
