import type { ReactNode } from 'react';
import { ArrowRight, Plus, Share2 } from 'lucide-react';
import { useGameUI } from '@/features/game-core/ui/context';
import { ActionButton } from '../ActionButton';
import styles from './index.module.less';

export interface GameLobbyHeroProps {
  decoration?: ReactNode;
  testId?: string;
  title?: ReactNode;
  titleLines?: readonly string[];
  description?: ReactNode;
  eyebrow?: ReactNode;
  media?: ReactNode;
  caption?: ReactNode;
  onCreate: () => void;
  onShare: () => void;
  className?: string;
  createDisabled?: boolean;
  shareDisabled?: boolean;
}
export function GameLobbyHero({ title, titleLines, description, eyebrow, media, caption, decoration, onCreate, onShare, className = '', createDisabled, shareDisabled, testId }: GameLobbyHeroProps) {
  const config = useGameUI();
  const lines = titleLines ?? config?.lobby.titleLines;
  const heading = lines ? lines.map((line, index) => <span key={index}>{line}{index < lines.length - 1 && <br />}</span>) : title;
  const content = media ?? (config?.lobby.image ? <img src={config.lobby.image} alt="" /> : config ? <config.Mark size={160} /> : undefined);
  return <section className={`${styles.hero} ${className}`} data-game-lobby-hero data-game-mobile-lobby-hero data-testid={testId}>
    <div className={styles.media} data-game-lobby-hero-media>{content}</div><div className={styles.shade} />
    {decoration && <div className={styles.decoration}>{decoration}</div>}<div className={styles.copy} data-game-lobby-hero-copy>
      {(eyebrow ?? config?.lobby.eyebrow) && <small className={styles.eyebrow}>{eyebrow ?? config?.lobby.eyebrow}</small>}
      <h1>{heading}</h1><p>{config?.lobby.description ?? description}</p>
      <div className={styles.actions} data-game-lobby-hero-actions>
        <ActionButton variant="primary" disabled={createDisabled} onClick={onCreate}><Plus size={17} />创建房间<ArrowRight size={16} /></ActionButton>
        <ActionButton disabled={shareDisabled} onClick={onShare}><Share2 size={16} />分享游戏</ActionButton>
      </div>
    </div>
    {(caption ?? config?.lobby.caption) && <span className={styles.caption}>{caption ?? config?.lobby.caption}</span>}
  </section>;
}
