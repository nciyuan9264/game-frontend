import { createGameRoom, listGameRooms, lookupGameRoom } from '@/features/game-core/api/room';
import type { LobbyRoomLike } from '@/features/game-core/model/room';
export const createHunaoRoom = (visibility: string, maxPlayers: number, signal?: AbortSignal) => createGameRoom('hunao', { visibility, maxPlayers, turnTimeoutSeconds: 120 }, { signal });
export const listHunaoRooms = (signal?: AbortSignal) => listGameRooms<LobbyRoomLike>('hunao', { signal });
export const lookupHunaoRoom = (id: string, signal?: AbortSignal) => lookupGameRoom<LobbyRoomLike>('hunao', id, { signal });
