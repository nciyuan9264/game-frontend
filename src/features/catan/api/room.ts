import { createGameRoom, listGameRooms, lookupGameRoom } from '@/features/game-core/api/room';
import type { CatanRoom, Visibility } from '../model/types';
export const createCatanRoom = (visibility: Visibility, signal?: AbortSignal) => createGameRoom('catan', { visibility, maxPlayers: 4, turnTimeoutSeconds: 120 }, { signal, authFailure: 'redirect' });
export const listCatanRooms = (signal?: AbortSignal) => listGameRooms<CatanRoom>('catan', { signal, authFailure: 'redirect' });
export const lookupCatanRoom = (roomID: string, signal?: AbortSignal) => lookupGameRoom<CatanRoom>('catan', roomID, { signal, authFailure: 'redirect' });
