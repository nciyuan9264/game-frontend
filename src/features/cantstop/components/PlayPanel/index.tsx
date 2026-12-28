import { useLayoutEffect, useRef } from 'react';
import { ArrowRight, CheckCircle2, Dices, Flag, Mountain, ShieldCheck, TriangleAlert } from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameScrollRegion } from '@/components/GameUI/GameScrollRegion';
import { PlayDice } from '../PlayDice';
import type { GameSnapshot } from '../../model/session';
import { playerName } from '../../model/session';
import { bustRiskPercent, formatColumns, optionDeltaText, peakColumns, turnGain } from '../../model/board';
import { isMyTurn, isTransition } from '../../model/selectors';

export function PlayPanel({ data, enabled, selectedActionID, hoveredActionID, setSelectedActionID, setHoveredActionID, onRoll, onAdvance, onBank, request, reduced, onLand, pending }: {
  data: GameSnapshot; enabled: boolean; selectedActionID?: string; hoveredActionID?: string; setSelectedActionID: (value?: string) => void; setHoveredActionID: (value?: string) => void;
  onRoll: () => void; onAdvance: () => void; onBank: () => void; request: number; reduced: boolean; onLand: (index: number) => void; pending?: string;
}) {
  const root = useRef<HTMLElement>(null), d = data.roomData, phase = d.gameStatus, self = isMyTurn(data), canAct = enabled && self;
  const gain = turnGain(data), peaks = peakColumns(data), risk = bustRiskPercent(data);
  const selected = d.pairingOptions.find(option => option.actionID === selectedActionID);
  const inspected = selected ?? d.pairingOptions.find(option => option.actionID === hoveredActionID);
  useLayoutEffect(() => { const owner = root.current?.querySelector<HTMLElement>('[data-game-scroll-region="cantstop-decision"]'); if (owner) owner.scrollTop = 0; }, [data.matchID, d.turnNumber, d.rollNumber, phase]);
  if (phase === 'end') return <section className="cs-decision-panel" data-game-match-surface><header>
    <span className="cs-eyebrow">GAME COMPLETE</span><h2>本局已经结束。</h2><p>可以查看终局棋盘或返回结算页。</p></header></section>;
  const heading = phase === 'choose' ? '选一组路线' : phase === 'decide' ? '继续还是收手' : phase === 'banked' ? '进度已保存' : phase === 'bust' ? '这次失足了' : phase === 'waiting' ? '正在同步牌桌' : self ? '轮到你出发' : `${playerName(d.currentPlayer, d.players)}的回合`;
  return <section ref={root} className={`cs-decision-panel cs-live-decision phase-${phase}`} data-game-match-surface aria-label="当前行动">
    <header className="cs-decision-heading"><div className="cs-decision-copy"><span className="cs-eyebrow">YOUR MOVE · 第 {d.turnNumber} 回合</span><h2 title={heading}>{heading}</h2></div>
      <div className="cs-phase-visual" data-cs-result={phase === 'banked' || phase === 'waiting'}>
        <PlayDice dice={d.dice} rollNumber={d.rollNumber} turnKey={`${data.matchID}:${d.turnNumber}`} request={request} reduced={reduced} groups={inspected?.diceIndexes} onLand={onLand} />
        {(phase === 'banked' || phase === 'waiting') && <span className="cs-phase-mark" aria-label={phase === 'banked' ? '已保存本轮进度' : '正在准备'}>{phase === 'banked' ? <ShieldCheck size={29} /> : <Mountain size={29} />}</span>}
      </div></header>
    <GameScrollRegion name="cantstop-decision" aria-label="配对与决策" className="cs-decision-content">
      {phase === 'choose' && <><div className="cs-pairings">{d.pairingOptions.map((option, index) => <button type="button" key={option.actionID} disabled={!canAct}
        className={selectedActionID === option.actionID ? 'selected' : ''} aria-pressed={selectedActionID === option.actionID} data-testid={`cantstop-option-${index}`} data-cs-action-id={option.actionID}
        aria-label={`配对 ${index + 1}：${option.sums.join(' 和 ')}，${optionDeltaText(option)}`} onMouseEnter={() => setHoveredActionID(option.actionID)} onMouseLeave={() => setHoveredActionID(undefined)} onClick={() => setSelectedActionID(option.actionID)}>
        <div className="cs-pair-sums">{option.sums.map((sum, i) => <span key={i} className={option.advances[sum] ? '' : 'blocked'}>{i > 0 && <small>{option.sums[0] === sum ? '×' : '+'}</small>}<b>{option.sums[0] === sum && i > 0 ? 2 : sum}</b></span>)}</div>
        <strong>{selectedActionID === option.actionID ? <CheckCircle2 size={17} /> : <i />}</strong><em>{optionDeltaText(option)}</em>
      </button>)}</div>{self && d.pairingOptions.length === 1 && <p className="cs-choice-note">唯一可走方案，已为你预选。</p>}
        {!d.pairingOptions.length && <p className="cs-choice-note">等待服务端同步本轮结果。</p>}</>}
      {phase === 'decide' && <div className={`cs-risk-card ${peaks.length ? 'peak' : ''}`}><span>{peaks.length ? <Flag size={16} /> : <Mountain size={16} />}{peaks.length ? '到顶待保存' : '本轮未保存'}</span>
        <b>{peaks.length ? formatColumns(peaks) : `+${gain} 步`}</b><p>{peaks.length ? '收手才会占领；继续掷骰仍可能失去本轮进度。' : '收手留下脚印；再掷无路可走，本轮进度归零。'}</p>
        <div><small>下一掷失手风险</small><strong>{risk}%</strong><i><em style={{ width: `${risk}%` }} /></i></div></div>}
      {(phase === 'roll' || phase === 'waiting') && <div className="cs-ready-hint"><Mountain size={42} /><p>{phase === 'waiting' ? '牌桌同步后即可开始。' : '掷出四枚骰子，选择一组有效路线。'}</p><small>一轮最多启用三条路线</small></div>}
      {isTransition(data) && <div className={`cs-transition-summary ${phase}`}><span>{phase === 'bust' ? <TriangleAlert size={29} /> : <ShieldCheck size={29} />}</span>
        <div><b>{phase === 'bust' ? `失去 ${d.lostGain} 步` : `保存 ${d.lastAction?.gain ?? 0} 步`}</b><p>{phase === 'bust' ? '旧脚印仍在，下一轮再来。' : '临时路标已成为永久脚印。'}</p></div>
        <small>接下来轮到 {playerName(d.nextPlayer, d.players)}，自动进入下一回合。</small></div>}
    </GameScrollRegion>
    <div className="cs-decision-controls">
      {(phase === 'roll' || phase === 'waiting') && <ActionButton variant="primary" disabled={!canAct || phase === 'waiting'} pending={pending === 'game_roll_dice'} onClick={onRoll}>掷出四枚骰子<Dices size={16} /></ActionButton>}
      {phase === 'choose' && <ActionButton variant="primary" disabled={!canAct || !selected} pending={pending === 'game_advance'} onClick={onAdvance}>{selected ? `前进 ${selected.stepCount} 步` : '选择一组路线'}<ArrowRight size={16} /></ActionButton>}
      {phase === 'decide' && <><ActionButton variant="primary" disabled={!canAct} pending={pending === 'game_roll_dice'} onClick={onRoll}>继续掷骰<Dices size={16} /></ActionButton>
        <ActionButton disabled={!canAct || gain <= 0} pending={pending === 'game_bank'} onClick={onBank}>收手保存<ShieldCheck size={16} /></ActionButton></>}
      {isTransition(data) && <span className="cs-auto-next" role="status">自动轮换中<ArrowRight size={15} /></span>}
    </div>
  </section>;
}
