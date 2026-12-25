import { GameReplayHeading } from '../GameReplay';
import type { ReactNode } from 'react';



import { GameMatchTopbar } from '../GameMatchTopbar';

export interface GameMobileTopbarProps {
  onBack: () => void;
  backLabel: string;
  kicker?: ReactNode;
  title: ReactNode;
  status?: ReactNode;
  actions?: ReactNode;
  className?: string;
  testId?: string;
}

export function GameMobileTopbar({
  onBack,
  backLabel,
  kicker,
  title,
  status,
  actions,
  className,
  testId,
}: GameMobileTopbarProps) {
  return <GameMatchTopbar onBack={onBack} backLabel={backLabel} title={title} kicker={kicker}
    status={status} legacyActions={actions} className={className} testId={testId} />;
}

export function GameMobileTopbarCountdown({ children }: { children: ReactNode }) {
  return <span role="timer" data-game-turn-countdown>{children}</span>;
}

export interface GameMobileReplayHeadingProps {
  backTo: string;
  backLabel: string;
  kicker: ReactNode;
  title: ReactNode;
  className?: string;
}

export function GameMobileReplayHeading({
  backTo,
  backLabel,
  kicker,
  title,
  className,
}: GameMobileReplayHeadingProps) {
  return <GameReplayHeading backTo={backTo} backLabel={backLabel} kicker={kicker} title={title} className={className} />;
}
