import { createGameRoom, listGameRooms, lookupGameRoom } from '@/features/game-core/api/room';
import type { SevenWondersRoom, Visibility } from '../model/types';
export const createSevenWondersRoom = (visibility: Visibility, signal?: AbortSignal) => createGameRoom('sevenwonders', { visibility, maxPlayers: 2, turnTimeoutSeconds: 60 }, { signal, authFailure: 'redirect' });
export const listSevenWondersRooms = (signal?: AbortSignal) => listGameRooms<SevenWondersRoom>('sevenwonders', { signal, authFailure: 'redirect' });
export const lookupSevenWondersRoom = (roomID: string, signal?: AbortSignal) => lookupGameRoom<SevenWondersRoom>('sevenwonders', roomID, { signal, authFailure: 'redirect' });
