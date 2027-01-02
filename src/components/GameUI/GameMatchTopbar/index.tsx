import type { ReactNode } from 'react';
import { ArrowLeft, BookOpen, History, Lightbulb, List, Settings2, Flag, Trophy, UserPlus } from 'lucide-react';
import TurnCountdown from '@/components/TurnCountdown';
import type { GameCapabilityID } from '@/features/game-core/ui/types';
import { useGameUI } from '@/features/game-core/ui/context';
import styles from './index.module.less';
import { GameMusicControl } from '../GameAudio/GameMusicControl';
export interface GameMatchAction {
  id: GameCapabilityID; label: string; icon?: ReactNode; onAction: () => void;
  disabled?: boolean; pressed?: boolean;
}
export interface GameMatchTopbarProps {
  scene?: 'match' | 'room';
  onBack: () => void; backLabel: string; title: ReactNode; kicker?: ReactNode;
  status?: ReactNode; deadline?: string; actions?: readonly GameMatchAction[];
  businessActions?: ReactNode;
  legacyActions?: ReactNode; className?: string; testId?: string;
}
const order: GameCapabilityID[] = ['rules', 'activity', 'history', 'hint', 'settings', 'invite', 'result', 'end-vote', 'resign'];
const icons = { rules: BookOpen, activity: List, history: History, hint: Lightbulb, settings: Settings2, invite: UserPlus, resign: Flag, result: Trophy, 'end-vote': Flag };
export function GameMatchTopbar({ scene = 'match', onBack, backLabel, title, kicker, status, deadline, actions = [], businessActions, legacyActions, className = '', testId }: GameMatchTopbarProps) {
  const config = useGameUI();
  const visible = [...actions].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  // Use the game's static capacity, so changing player or timer never moves actions.
  const musicTight = config ? config.play.capabilities.length >= 2
    : visible.length >= 2 || businessActions != null || legacyActions != null;
  return <header className={`${styles.topbar} ${className}`} data-game-music-tight={musicTight ? '' : undefined} data-game-match-topbar={scene === 'match' ? '' : undefined} data-game-mobile-topbar={scene === 'match' ? '' : undefined} data-game-room-heading={scene === 'room' ? '' : undefined} data-testid={testId}>
    <button type="button" className={styles.back} aria-label={backLabel} onClick={onBack}><ArrowLeft size={19} /></button>
    <div className={styles.identity} data-game-mobile-topbar-identity>{kicker != null && <small>{kicker}</small>}<strong title={typeof title === 'string' ? title : undefined} role={scene === 'room' ? 'heading' : undefined} aria-level={scene === 'room' ? 1 : undefined}>{title}</strong></div>
    {(deadline || status != null) && <div className={styles.status} data-game-mobile-topbar-status>{deadline ? <TurnCountdown deadline={deadline} bare /> : status}</div>}
    {(visible.length > 0 || businessActions != null || legacyActions != null) && <div className={styles.actions} data-game-mobile-topbar-actions>
      {visible.map(action => { const Icon = icons[action.id]; return <button type="button" key={action.id} aria-label={action.label}
        aria-pressed={action.pressed} disabled={action.disabled} onClick={action.onAction} data-game-match-capability={action.id}>{action.icon ?? <Icon size={22} />}<span>{action.label}</span></button>; })}
      {businessActions}{legacyActions}
    </div>}
    <GameMusicControl />
  </header>;
}
