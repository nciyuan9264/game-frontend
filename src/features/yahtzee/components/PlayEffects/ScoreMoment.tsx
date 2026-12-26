import { Check, Sparkles, Trophy } from 'lucide-react';
import { categoryName } from '../../model/types';
import type { ScoreEvent } from './events';
export function ScoreMoment({ event }: { event: ScoreEvent }) {
  return <div key={event.key} className={`yz-score-moment yz-moment-${event.tier}`} role="status" data-testid="score-moment" data-score-amount={event.amount}>
    <span className="yz-moment-medal">{event.tier === 'zero' ? <Check size={24} /> : event.tier === 'ordinary' ? <Sparkles size={25} /> : <Trophy size={28} />}</span>
    <div className="yz-moment-copy"><small>{event.tier === 'zero' ? '已记录' : event.tier === 'yahtzee' ? 'YAHTZEE!' : event.tier === 'great' ? 'NICE COMBO' : 'SCORE UP'}</small>
      <strong className="yz-moment-title">{event.tier === 'zero' ? '留给下一掷' : event.tier === 'yahtzee' ? '五同，好分入账！' : event.tier === 'great' ? `${categoryName(event.category)}达成！` : '得分入袋！'}</strong>
      <span>{categoryName(event.category)} · 已计入总分</span></div>
    <strong className="yz-moment-amount">{event.amount > 0 ? '+' : ''}{event.amount}<small>分</small></strong>
  </div>;
}
