import { createGameRoom, listGameRooms, lookupGameRoom } from '@/features/game-core/api/room';
import type { YahtzeeRoom, Visibility } from '../model/types';
export const createYahtzeeRoom = (visibility: Visibility, signal?: AbortSignal, maxPlayers = 4) => createGameRoom('yahtzee', { visibility, maxPlayers, turnTimeoutSeconds: 120 }, { signal, authFailure: 'redirect' });
export const listYahtzeeRooms = (signal?: AbortSignal) => listGameRooms<YahtzeeRoom>('yahtzee', { signal, authFailure: 'redirect' });
export const lookupYahtzeeRoom = (roomID: string, signal?: AbortSignal) => lookupGameRoom<YahtzeeRoom>('yahtzee', roomID, { signal, authFailure: 'redirect' });

