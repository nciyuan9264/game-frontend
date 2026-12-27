import { Check, RefreshCw } from 'lucide-react';
import type { YahtzeeScoreOption } from '@/api/generated/game-platform';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { categoryName } from '../../model/types';

export function MatchActions({ mode, density, option, rollCount, interactive, canRoll, rolling, scoring, currentName,
  onRoll, onConfirm, onOwnCard, onCurrentPlayer, onCloseReview }: {
  mode: 'turn' | 'waiting' | 'review' | 'ended';
  density: 'tall' | 'regular' | 'compact';
  option?: YahtzeeScoreOption;
  rollCount: number;
  interactive: boolean;
  canRoll: boolean;
  rolling: boolean;
  scoring: boolean;
  currentName: string;
  onRoll: () => void;
  onConfirm: () => void;
  onOwnCard: () => void;
  onCurrentPlayer: () => void;
  onCloseReview: () => void;
}) {
  const bonus = (option?.upperBonus ?? 0) + (option?.yahtzeeBonus ?? 0);
  const preview = (option?.score ?? 0) + bonus;
  return <div className="yz-match-actions" data-yz-density={density} data-yz-action-mode={mode}>
    <div className="yz-selection-summary" aria-live="polite">
      {mode === 'ended' ? <span>本局成绩已确认</span> : mode === 'review' ? <span>正在查看其他玩家的计分卡</span>
        : mode === 'waiting' ? <span className="yz-waiting-copy" title={currentName}>等待{currentName}完成回合</span>
          : option ? <><Check size={14} /><span>已选{categoryName(option.category)}</span><strong data-game-score-preview>{preview}<small>分</small></strong>{bonus > 0 && <small>含奖励 +{bonus}</small>}</>
            : <span>{rollCount === 0 ? '先掷骰，再选择计分项' : '选择计分项，或继续再掷'}</span>}
    </div>
    {mode === 'turn' ? <div className="yz-action-buttons">
      <ActionButton disabled={!canRoll} pending={rolling} onClick={onRoll} data-click-sound="false" data-testid="roll-dice"
        aria-label={rollCount === 0 ? '掷骰' : `再掷，还剩 ${3 - rollCount} 次`}><RefreshCw size={16} />{rollCount === 0 ? '掷骰' : '再掷'}<small>· {3 - rollCount}次</small></ActionButton>
      <ActionButton variant="primary" disabled={!interactive || !option} pending={scoring} onClick={onConfirm} data-click-sound="false" data-testid="confirm-score">
        {option ? `确认 ${preview} 分` : '确认计分'}
      </ActionButton>
    </div> : <ActionButton className="yz-waiting-action" onClick={mode === 'review' ? onOwnCard : mode === 'ended' ? onCloseReview : onCurrentPlayer}>
      {mode === 'review' ? '回到我的计分卡' : mode === 'ended' ? '返回结算' : '查看当前玩家'}
    </ActionButton>}
  </div>;
}
