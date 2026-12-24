import type { YahtzeePlayerState, YahtzeeScoreOption } from '@/api/generated/game-platform';
import { Check, LockKeyhole } from 'lucide-react';
import { categories } from '../../model/types';
export function Scorecard({ player, options = [], selected = '', onSelect, disabled = true, section = 'all' }: { player: YahtzeePlayerState; options?: YahtzeeScoreOption[]; selected?: string; onSelect?: (category: string) => void; disabled?: boolean; section?: 'upper' | 'lower' | 'all' }) {
  const values = section === 'upper' ? categories.slice(0, 6) : section === 'lower' ? categories.slice(6) : categories;
  return <div className="yz-scorecard">{values.map((c, i) => {
    const filled = player.scores[c.id] !== undefined; const option = options.find(o => o.category === c.id);
    return <button type="button" key={c.id} disabled={disabled || filled || !option} onClick={() => onSelect?.(c.id)} aria-pressed={selected === c.id} data-testid={`score-${c.id}`} className={filled ? 'yz-score-filled' : selected === c.id ? 'yz-score-selected' : ''}>
      <span className="yz-score-icon" aria-hidden="true">{section !== 'lower' && i < 6 ? i + 1 : filled ? <Check size={14} /> : '◇'}</span>
      <span><b>{c.label}</b><small>{c.rule}</small></span><strong>{filled ? player.scores[c.id] : option ? option.score : '—'}</strong>
      {filled ? <Check size={13} /> : !option ? <LockKeyhole size={13} /> : <span aria-hidden="true">›</span>}
    </button>;
  })}</div>;
}
