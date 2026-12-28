import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Share2 } from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import type { GameType } from '@/hooks/useGameType';
import { ResultShareDialog } from './ResultShareDialog';
import { ResultSharePreloader } from './ResultSharePreloader';

export function ResultShareAction({
  gameType,
  matchID,
  presentation = 'button',
}: {
  gameType: GameType;
  matchID: string;
  presentation?: 'button' | 'icon';
}) {
  const [open, setOpen] = useState(false);
  return <>
    <ResultSharePreloader gameType={gameType} matchID={matchID} />
    <ActionButton
      data-game-final-result-action="share"
      aria-label={presentation === 'icon' ? '分享战绩' : undefined}
      title={presentation === 'icon' ? '分享战绩' : undefined}
      variant={presentation === 'icon' ? 'quiet' : 'secondary'}
      onClick={() => setOpen(true)}
    >
      <Share2 size={presentation === 'icon' ? 18 : 16} />
      {presentation === 'button' && '分享战绩'}
    </ActionButton>
    {open && createPortal(<ResultShareDialog
      gameType={gameType}
      matchID={matchID}
      onClose={() => setOpen(false)}
    />, document.body)}
  </>;
}
