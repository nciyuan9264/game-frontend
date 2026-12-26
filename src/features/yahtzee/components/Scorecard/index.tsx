import type { YahtzeePlayerState, YahtzeeScoreOption } from '@/api/generated/game-platform';
import { Check, LockKeyhole } from 'lucide-react';
import { categories } from '../../model/types';
export function Scorecard({ player, options = [], selected = '', onSelect, disabled = true, section = 'all', showUnavailable = true, layout = 'rows' }: { player: YahtzeePlayerState; options?: YahtzeeScoreOption[]; selected?: string; onSelect?: (category: string) => void; disabled?: boolean; section?: 'upper' | 'lower' | 'all'; showUnavailable?: boolean; layout?: 'rows' | 'cards' }) {
  const values = section === 'upper' ? categories.slice(0, 6) : section === 'lower' ? categories.slice(6) : categories;
  return <div className="yz-scorecard" data-yz-score-layout={layout} data-yz-score-section={section}>{values.map((c, i) => {
    const filled = player.scores[c.id] !== undefined; const option = options.find(o => o.category === c.id);
    return <button type="button" key={c.id} disabled={disabled || filled || !option} onClick={() => onSelect?.(c.id)} aria-pressed={selected === c.id} data-testid={`score-${c.id}`} data-yz-category={c.id} className={filled ? 'yz-score-filled' : selected === c.id ? 'yz-score-selected' : ''}
      aria-label={`${c.label}，${filled ? `已记录 ${player.scores[c.id]} 分` : option ? `本次可得 ${option.score} 分` : showUnavailable ? '当前不可选择' : '尚未计分'}`}>
      <span className="yz-score-icon" aria-hidden="true">{section !== 'lower' && i < 6 ? i + 1 : filled ? <Check size={14} /> : '◇'}</span>
      <span className="yz-score-copy"><b>{layout === 'cards' && selected === c.id && !filled && <Check size={14} className="yz-selected-check" />}{c.label}</b><small>{filled && layout === 'cards' ? '已记录' : c.rule}</small></span>
      <strong>{filled ? player.scores[c.id] : option ? `${layout === 'cards' ? '+' : ''}${option.score}` : '—'}</strong>
      <span className="yz-score-state" aria-hidden="true">{filled ? <Check size={13} /> : !option ? showUnavailable && <LockKeyhole size={13} /> : layout === 'rows' && !disabled && '›'}</span>
    </button>;
  })}</div>;
}
