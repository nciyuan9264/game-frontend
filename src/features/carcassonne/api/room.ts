import { createGameRoom, listGameRooms, lookupGameRoom } from '@/features/game-core/api/room';
import type { CarcassonneRoom, Visibility } from '../model/types';
export const createCarcassonneRoom = (visibility: Visibility, signal?: AbortSignal) => createGameRoom('carcassonne', { visibility, maxPlayers: 5, turnTimeoutSeconds: 60 }, { signal, authFailure: 'redirect' });
export const listCarcassonneRooms = (signal?: AbortSignal) => listGameRooms<CarcassonneRoom>('carcassonne', { signal, authFailure: 'redirect' });
export const lookupCarcassonneRoom = (roomID: string, signal?: AbortSignal) => lookupGameRoom<CarcassonneRoom>('carcassonne', roomID, { signal, authFailure: 'redirect' });
