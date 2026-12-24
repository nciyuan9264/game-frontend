import { useGameLeave } from '@/features/game-core/hooks/useGameLeave';

export function useSevenWondersLeave(closeConnection: () => void) {
  return useGameLeave(closeConnection, '/game/sevenwonders');
}
