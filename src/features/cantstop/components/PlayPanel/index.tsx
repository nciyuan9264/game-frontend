import { useLayoutEffect, useRef } from 'react';
import { ArrowRight, ArrowUpRight, Bot, Check, Dices, Mountain, ShieldCheck, TriangleAlert } from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameScrollRegion } from '@/components/GameUI/GameScrollRegion';
import { PlayDice } from '../PlayDice';
import type { GameSnapshot } from '../../model/session';
import { playerName } from '../../model/session';
import { bustRiskPercent, dicePairText, formatColumns, optionDeltaText, peakColumns, turnGain } from '../../model/board';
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
  const heading = phase === 'choose' ? '选一组，向上走。' : phase === 'decide' ? '继续，还是收手？' : phase === 'banked' ? '这几步，稳稳留下。' : phase === 'bust' ? '没关系，下回再来。' : phase === 'waiting' ? '正在同步牌桌' : self ? '新的回合，出发。' : `${playerName(d.currentPlayer, d.players)}的回合`;
  return <section ref={root} className={`cs-decision-panel cs-live-decision phase-${phase}`} aria-label="当前行动">
    <header className="cs-decision-heading"><div className="cs-decision-copy"><span className="cs-eyebrow">{self ? 'YOUR MOVE' : 'CURRENT MOVE'} · 第 {d.rollNumber || 1} 掷</span><h2 title={heading}>{heading}</h2></div>
      <div className="cs-phase-visual" data-cs-result={phase === 'banked' || phase === 'waiting'}>
        <PlayDice dice={d.dice} rollNumber={d.rollNumber} turnKey={`${data.matchID}:${d.turnNumber}`} request={request} reduced={reduced} groups={inspected?.diceIndexes} onLand={onLand} />
        {(phase === 'banked' || phase === 'waiting') && <span className="cs-phase-mark" aria-label={phase === 'banked' ? '已保存本轮进度' : '正在准备'}>{phase === 'banked' ? <ShieldCheck size={29} /> : <Mountain size={29} />}</span>}
      </div></header>
    <GameScrollRegion name="cantstop-decision" aria-label="配对与决策" className="cs-decision-content">
      {!self && ['roll', 'choose', 'decide'].includes(phase) && <div className="cs-peer-status"><Bot size={24} /><div><b>{playerName(d.currentPlayer, d.players)}正在{phase === 'choose' ? '选择路线' : phase === 'decide' ? '权衡下一步' : '准备掷骰'}…</b><p>同样的四枚骰子，同样的攀登规则。</p></div></div>}
      {self && phase === 'choose' && <><div className={`cs-pairings count-${d.pairingOptions.length}`}>{d.pairingOptions.map((option, index) => <button type="button" key={option.actionID} disabled={!canAct} data-click-sound="false"
        className={selectedActionID === option.actionID ? 'selected' : ''} aria-pressed={selectedActionID === option.actionID} data-testid={`cantstop-option-${index}`} data-cs-action-id={option.actionID}
        aria-label={`配对 ${index + 1}：${option.sums.join(' 和 ')}，${optionDeltaText(option)}`} onMouseEnter={() => setHoveredActionID(option.actionID)} onMouseLeave={() => setHoveredActionID(undefined)} onClick={() => setSelectedActionID(option.actionID)}>
        <div className="cs-pair-main"><div className="cs-pair-sums">{option.sums.map((sum, i) => <span key={i} className={option.advances[sum] ? '' : 'blocked'}>{i > 0 && <small>+</small>}<b>{sum}</b></span>)}</div><small>{dicePairText(option, d.dice)}</small></div>
        <strong><em>{optionDeltaText(option)}</em><span className="cs-selection-circle" aria-hidden="true">{selectedActionID === option.actionID && <Check size={11} strokeWidth={3} />}</span></strong>
      </button>)}</div>{self && selected && <p className="cs-choice-note">{selected.sums.some(sum => !selected.advances[sum]) ? `${selected.sums.filter(sum => !selected.advances[sum]).join('、')} 号不可用，只前进点亮的路线。` : '落点已预览，确认后才前进。'}{d.pairingOptions.length === 1 && <span>唯一可走方案</span>}</p>}
        {!d.pairingOptions.length && <p className="cs-choice-note">等待服务端同步本轮结果。</p>}</>}
      {self && phase === 'decide' && <div className={`cs-risk-card cs-decision-summary ${peaks.length ? 'peak' : ''}`}><div className="cs-gain-count"><small>本回合还未保存</small><b>+{gain}<span>步</span></b></div>
        <div className="cs-risk-copy"><span>下一掷无路可走 <b>{risk}%</b></span><i><em style={{ width: `${risk}%` }} /></i><small>{peaks.length ? `${formatColumns(peaks)}号已到顶，收手即可占领。` : '继续有风险，收手全部留下。'}</small></div></div>}
      {(self && phase === 'roll' || phase === 'waiting') && <div className="cs-ready-hint"><Mountain size={42} /><p>{phase === 'waiting' ? '牌桌同步后即可开始。' : '掷出四枚骰子，选择一组有效路线。'}</p><small>一轮最多启用三条路线</small></div>}
      {isTransition(data) && <div className={`cs-transition-summary ${phase}`}><span>{phase === 'bust' ? <TriangleAlert size={29} /> : <ShieldCheck size={29} />}</span>
        <div><b>{phase === 'bust' ? `失去 ${d.lostGain} 步` : `保存 ${d.lastAction?.gain ?? 0} 步`}</b><p>{phase === 'bust' ? '旧脚印仍在，下一轮再来。' : '临时路标已成为永久脚印。'}</p></div>
        <small>接下来轮到 {playerName(d.nextPlayer, d.players)}，自动进入下一回合。</small></div>}
    </GameScrollRegion>
    <div className="cs-decision-controls">
      {!self && ['roll', 'choose', 'decide'].includes(phase) && <ActionButton className="cs-main-action cs-await-action" variant="primary" disabled><Bot size={17}/>{playerName(d.currentPlayer, d.players)}的回合</ActionButton>}
      {(self && phase === 'roll' || phase === 'waiting') && <ActionButton data-testid="cantstop-roll" data-click-sound="false" className="cs-main-action" variant="primary" disabled={!canAct || phase === 'waiting'} pending={pending === 'game_roll_dice'} onClick={onRoll}>{pending === 'game_roll_dice' ? '掷骰中' : <><Dices size={18} />掷出四枚骰子<ArrowUpRight size={18} /></>}</ActionButton>}
      {self && phase === 'choose' && <ActionButton data-testid="cantstop-advance" data-click-sound="false" className="cs-main-action" variant="primary" disabled={!canAct || !selected} pending={pending === 'game_advance'} onClick={onAdvance}>{pending === 'game_advance' ? '前进中' : <>{selected ? `前进 ${selected.stepCount} 步` : '先选一组点数'}<ArrowUpRight size={18} /></>}</ActionButton>}
      {self && phase === 'decide' && <><ActionButton data-testid="cantstop-bank" data-click-sound="false" className="cs-bank-action" aria-label={`收手，保存 ${gain} 步`} disabled={!canAct || gain <= 0} pending={pending === 'game_bank'} onClick={onBank}>{pending === 'game_bank' ? '保存中' : <><ShieldCheck size={17} />收手 <b>+{gain}</b></>}</ActionButton>
        <ActionButton data-testid="cantstop-continue" data-click-sound="false" className="cs-main-action" variant="primary" disabled={!canAct} pending={pending === 'game_roll_dice'} onClick={onRoll}>{pending === 'game_roll_dice' ? '掷骰中' : <><Dices size={18} />继续掷骰</>}</ActionButton></>}
      {isTransition(data) && <span className="cs-auto-next" role="status">自动轮换中<ArrowRight size={15} /></span>}
    </div>
  </section>;
}
