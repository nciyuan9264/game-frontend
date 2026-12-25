import { createContext, useContext, type ReactNode } from 'react';
import type { GameUIConfig } from './types';
const GameUIContext = createContext<GameUIConfig | undefined>(undefined);
export const useGameUI = () => useContext(GameUIContext);
export function GameUIProvider({ config, children }: { config?: GameUIConfig; children: ReactNode }) {
  return <GameUIContext.Provider value={config}>{children}</GameUIContext.Provider>;
}
