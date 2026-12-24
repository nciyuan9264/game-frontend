import { useGameLeave } from '@/features/game-core/hooks/useGameLeave';

export function useCatanLeave(closeConnection: () => void) {
  return useGameLeave(closeConnection, '/game/catan');
}
