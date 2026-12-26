import { ArrowLeft } from 'lucide-react';
import type { AzulAction } from '@/api/generated/game-platform';
import type { GameSnapshot } from '../../model/session';
import { colorNames, sourceName, type MoveOption } from '../../model/types';
import { Tile } from '../Artwork';
import { RoundScore } from '../RoundScore';

export function TurnSummary({ data, playerID, selection, count, preview, action, onReset, resetDisabled, className = '' }: {
  data: GameSnapshot; playerID: string; selection?: { source: number; color: number }; count?: number;
  preview?: MoveOption; action?: AzulAction; onReset?: () => void; resetDisabled?: boolean; className?: string;
}) {
  const pick = selection ?? action;
  return <section className={`az-turn-summary ${className}`} aria-label={selection ? '拿砖与落位预览' : '当前行动与本轮得分'}>
    <header>
      {pick && <Tile color={pick.color} />}
      <div>{pick ? <><small>{sourceName(pick.source)}{selection && preview && ` · ${preview.row < 0 ? '地板行' : `第 ${preview.row + 1} 行`}`}</small><h2>{colorNames[pick.color]} ×{count ?? action?.count}</h2></> : <h2>正在选砖</h2>}</div>
      {onReset && <button type="button" className="az-reselect" disabled={resetDisabled} onClick={onReset}><ArrowLeft size={14} />重选花砖</button>}
    </header>
    <div className="az-turn-summary-details">
      <div><RoundScore data={data} playerID={playerID} inline /></div>
      <div className="az-turn-impact" role="status" aria-live="polite">
        {selection ? preview ? <><span>{preview.row < 0 ? '全部放入地板' : `放入 ${preview.placed} 块`}</span><span>{[preview.points > 0 ? `上墙 +${preview.points}` : '', preview.penalty > 0 ? `地板 −${preview.penalty}` : ''].filter(Boolean).join(' · ')}</span></> : <span>选择花纹行</span>
          : action ? <><span>{action.row < 0 ? `地板 ${action.count} 块` : `第 ${action.row + 1} 行 · ${action.placed} 块`}</span>{action.overflow > 0 && action.row >= 0 && <span className="az-turn-penalty">地板 {action.overflow} 块</span>}</> : null}
      </div>
    </div>
  </section>;
}
