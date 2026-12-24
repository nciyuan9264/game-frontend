import { useGameLeave } from '@/features/game-core/hooks/useGameLeave';

export function useAzulLeave(closeConnection: () => void) {
  return useGameLeave(closeConnection, '/game/azul');
}
