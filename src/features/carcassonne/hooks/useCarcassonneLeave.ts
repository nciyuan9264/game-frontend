import { useGameLeave } from '@/features/game-core/hooks/useGameLeave';

export function useCarcassonneLeave(closeConnection: () => void) {
  return useGameLeave(closeConnection, '/game/carcassonne');
}
