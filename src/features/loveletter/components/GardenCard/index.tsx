import type { CSSProperties } from 'react';
import { Check, Crown, Eye, Flower2, Heart, ScrollText, Shield, Swords } from 'lucide-react';
import type { LoveLetterCard } from '@/api/generated/game-platform';
import original from '../../assets/garden-original.webp';
import court from '../../assets/garden-court.png';
import { role } from '../../model/roles';
import styles from './index.module.less';

const originalRanks = [1, 2, 9];
const courtRanks = [0, 3, 4, 5, 6, 7, 8];

export function GardenRoleIcon({ rank, size = 16 }: { rank: number; size?: number }) {
  const Icon = [Eye,Swords,Eye,Swords,Shield,Crown,ScrollText,Crown,Flower2,Heart][rank] ?? Eye;
  return <Icon size={size} strokeWidth={1.35} aria-hidden="true" />;
}

/** C's original illustrations and the complementary court share one crop model. */
export function GardenPortrait({ rank = 1, className = '' }: { rank?: number; className?: string }) {
  const originalIndex = originalRanks.indexOf(rank);
  const generated = originalIndex < 0;
  const index = generated ? Math.max(0, courtRanks.indexOf(rank)) : originalIndex;
  const columns = generated ? 4 : 3, rows = generated ? 2 : 1;
  const style: CSSProperties = {
    backgroundImage: `url("${generated ? court : original}")`,
    backgroundSize: `${columns * 100}% ${rows * 100}%`,
    backgroundPosition: `${index % columns * 100 / (columns - 1)}% ${rows === 1 ? 0 : Math.floor(index / columns) * 100}%`,
    aspectRatio: generated ? '1 / 1' : '11 / 14',
  };
  return <span className={`${styles.portrait} ${className}`} aria-hidden="true"
    data-ll-art={rank} data-ll-art-source={generated ? 'garden-court' : 'garden-original'}>
    <span className={styles.tile} style={style} />
  </span>;
}

export function GardenCard({ card, rank, selected = false, disabled, compact = false,
  newlyDrawn = false, onClick, label }: {
  card?: LoveLetterCard; rank?: number; selected?: boolean; disabled?: boolean;
  compact?: boolean; newlyDrawn?: boolean; onClick?: () => void; label?: string;
}) {
  const value = rank ?? card?.rank ?? 9, item = role(value);
  const className = `${styles.card} ${compact ? styles.compact : ''} ${selected ? styles.selected : ''}`;
  const content = <>
    <span className={styles.picture}><GardenPortrait rank={value} /></span>
    <span className={styles.rank}>{value}</span>
    <span className={styles.copy}>
      <span className={styles.title}><strong>{item.name}</strong>{!compact && <small>{item.verb}</small>}</span>
      {!compact && <span className={styles.description} data-ll-card-description>{item.short}</span>}
    </span>
    {newlyDrawn && <span className={styles.newLetter}>新来信</span>}
    {selected && <span className={styles.selection}><Check size={11} />已选择</span>}
  </>;
  return onClick ? <button type="button" className={className} data-ll-card={value}
    aria-label={label ?? `选择${item.name}`} aria-pressed={selected}
    disabled={disabled} data-click-sound="false" onClick={onClick}>{content}</button>
    : <div className={className} data-ll-card={value} aria-label={`${value} ${item.name}`}>{content}</div>;
}
