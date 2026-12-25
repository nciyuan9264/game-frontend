import type { ComponentType, CSSProperties } from 'react';
import type { GameKey } from '@/features/home/model/gameCatalog';

export type GameUIID = GameKey;
export type GameCapabilityID = 'rules' | 'activity' | 'history' | 'hint' | 'settings' | 'invite' | 'resign' | 'result' | 'end-vote';
export type GameHeightTier = 'tall' | 'regular' | 'compact';
export type GameLayoutVariant = 'board-with-sidebar' | 'board-with-two-rails' | 'table';
export interface GameMarkProps { size?: number | string; className?: string }
export interface GameSemanticTheme { background: string; text: string; muted: string; accent: string; panel?: string; line?: string; mobile?: GameSemanticTheme }
export interface GameHeightPriority {
  essential: readonly string[];
  secondary: readonly string[];
  decorative: readonly string[];
  compact: string;
}
export interface GameUIConfig {
  presentation?: {room:Record<string,string>;profile:Record<string,string|string[]>;guide:{chapters:Record<string,string>[];eyebrow?:string}};
  gameType: GameUIID;
  name: string;
  brand: string;
  Mark: ComponentType<GameMarkProps>;
  theme: GameSemanticTheme;
  lobby: { titleLines: readonly string[]; description: string; eyebrow?: string; caption?: string; image?: string };
  play: { layout: GameLayoutVariant; capabilities: readonly GameCapabilityID[]; heightPriority: GameHeightPriority };
}
export type GameThemeStyle = CSSProperties & Record<`--game-ui-${string}`, string>;
