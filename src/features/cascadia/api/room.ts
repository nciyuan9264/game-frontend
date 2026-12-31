import { createGameRoom, listGameRooms, lookupGameRoom } from '@/features/game-core/api/room';
import type { CascadiaRoom, Visibility } from '../model/types';
export const createCascadiaRoom = (visibility: Visibility, maxPlayers: number, signal?: AbortSignal) => createGameRoom('cascadia', { visibility, maxPlayers, turnTimeoutSeconds: 60 }, { signal, authFailure: 'redirect' });
export const listCascadiaRooms = (signal?: AbortSignal) => listGameRooms<CascadiaRoom>('cascadia', { signal, authFailure: 'redirect' });
export const lookupCascadiaRoom = (id: string, signal?: AbortSignal) => lookupGameRoom<CascadiaRoom>('cascadia', id, { signal, authFailure: 'redirect' });
