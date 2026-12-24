import { useGameLeave } from '@/features/game-core/hooks/useGameLeave';

export function useTicketToRideLeave(closeConnection: () => void) {
  return useGameLeave(closeConnection, '/game/tickettoride');
}
