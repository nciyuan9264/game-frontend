import { createGameRoom, listGameRooms, lookupGameRoom } from '@/features/game-core/api/room';
import type { TicketToRideRoom, Visibility } from '../model/types';
export const createTicketToRideRoom = (visibility: Visibility, signal?: AbortSignal) => createGameRoom('tickettoride', { visibility, maxPlayers: 5, turnTimeoutSeconds: 120 }, { signal, authFailure: 'redirect' });
export const listTicketToRideRooms = (signal?: AbortSignal) => listGameRooms<TicketToRideRoom>('tickettoride', { signal, authFailure: 'redirect' });
export const lookupTicketToRideRoom = (roomID: string, signal?: AbortSignal) => lookupGameRoom<TicketToRideRoom>('tickettoride', roomID, { signal, authFailure: 'redirect' });
