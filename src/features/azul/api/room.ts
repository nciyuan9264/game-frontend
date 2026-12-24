import { createGameRoom, listGameRooms, lookupGameRoom } from '@/features/game-core/api/room';
import type { AzulRoom, Visibility } from '../model/types';
export const createAzulRoom = (visibility: Visibility, signal?: AbortSignal) => createGameRoom('azul', { visibility, maxPlayers: 4, turnTimeoutSeconds: 60 }, { signal, authFailure: 'redirect' });
export const listAzulRooms = (signal?: AbortSignal) => listGameRooms<AzulRoom>('azul', { signal, authFailure: 'redirect' });
export const lookupAzulRoom = (roomID: string, signal?: AbortSignal) => lookupGameRoom<AzulRoom>('azul', roomID, { signal, authFailure: 'redirect' });
