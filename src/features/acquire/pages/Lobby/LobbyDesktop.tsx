import { LobbyMobile } from './LobbyMobile';
import type { LobbyViewProps } from './parts';

/** Compatibility entry; both devices share GameLobbyPage. */
export function LobbyDesktop(props: LobbyViewProps) { return <LobbyMobile {...props} />; }
