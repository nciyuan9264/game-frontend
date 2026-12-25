import { GameMatchLayout } from '@/components/GameUI/GameMatchLayout';
import { GameMatchViewport } from '@/components/GameUI/GameMatchViewport';
import { useGameElementSize } from '@/components/GameUI/GameViewport';
import type { CSSProperties } from 'react';
import { useEffect, useState } from 'react';
import { Dices, RefreshCw, Sparkles } from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameMatchTopbar } from '@/components/GameUI/GameMatchTopbar';
import { GameTabs } from '@/components/GameUI/GameTabs';
import { Feedback } from '@/components/GameUI/Panel';
import { PlayerAvatar } from '../../components/AppShell';
import { Dice } from '../../components/Dice';
import { Dialog } from '../../components/Dialog';
import { Scorecard } from '../../components/Scorecard';
import { bird } from '../../components/Artwork';
import type { YahtzeeSession } from '../../hooks/useYahtzeeSession';
import { playerName, type GameSnapshot } from '../../model/session';
import { categories, categoryName } from '../../model/types';
import { Results } from '../Results';

export function Play({ session, data, onLeave, onStartNextMatch, startNextMatchPending }: { session: YahtzeeSession; data: GameSnapshot; onLeave: () => void; onStartNextMatch: () => void; startNextMatchPending: boolean }) {
  const d = data.roomData;
  const scoreArea = useGameElementSize<HTMLDivElement>();
  const [selected, setSelected] = useState('');
  const [section, setSection] = useState<'upper' | 'lower'>('upper');
  const [viewID, setViewID] = useState(data.playerId);
  const [dialog, setDialog] = useState<'zero' | 'rules' | ''>('');
  const [review, setReview] = useState(false);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const enabled = session.connection.status === 'connected' && !session.pending;
  const myTurn = d.gameStatus === 'play' && d.currentPlayer === data.playerId;
  const interactive = enabled && myTurn && viewID === data.playerId;
  const option = d.scoreOptions.find(o => o.category === selected);
  const player = data.playerData[viewID] ?? data.playerData[data.playerId];
  const signature = `${data.matchID}:${d.turnNumber}:${d.phaseVersion}`;
  useEffect(() => { setSelected(''); setDialog(current => current === 'zero' ? '' : current); }, [signature]);
  const submitScore = () => { if (interactive && option && session.submit('game_score', { category: option.category })) setDialog(''); };
  const confirm = () => { if (!interactive || !option) return; if (option.score === 0) setDialog('zero'); else submitScore(); };
  const roll = () => session.submit('game_roll_dice');
  const canRoll = interactive && d.rollCount < 3 && !d.held.every(Boolean);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (dialog || !interactive || event.ctrlKey || event.metaKey || event.altKey || event.repeat || (event.target as HTMLElement).closest('input,textarea,select,[contenteditable=true]')) return;
      if (/^[1-5]$/.test(event.key) && d.rollCount > 0 && d.rollCount < 3) { event.preventDefault(); session.submit('game_hold_die', { index: Number(event.key) - 1 }); }
      if (event.key.toLowerCase() === 'r' && canRoll) { event.preventDefault(); roll(); }
      if (event.key === 'Enter' && !(event.target as HTMLElement).closest('button,a') && option) { event.preventDefault(); confirm(); }
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  });
  if (d.gameStatus === 'end' && data.result && !review) return <Results data={data} onExit={onLeave} onReview={() => setReview(true)} onRematch={onStartNextMatch} enabled={enabled} rematchPending={startNextMatchPending} />;
  const status = d.gameStatus === 'waiting' ? '正在同步牌桌' : d.gameStatus === 'end' ? '本局已完成' : myTurn ? '轮到你掷骰' : `${playerName(d.currentPlayer, d.players)}的回合`;
  return <GameMatchViewport variant="table" topbar={<GameMatchTopbar onBack={onLeave} backLabel="离开当前牌桌" kicker="YAHTZEE · 房间号" title={data.roomID} deadline={d.gameStatus === 'play' ? d.turnDeadline : undefined} actions={[{ id: 'rules', label: '计分快速参考', onAction: () => setDialog('rules') }]}/>}><div className={`yz-play ${reduced ? 'yz-reduced' : ''}`} data-game-play-content><div className="yz-players" role="region" tabIndex={0} data-game-scroll-region="x" aria-label="玩家已确认成绩">{d.playerOrder.map(id => <button type="button" key={id} aria-pressed={viewID === id} className={d.currentPlayer === id ? 'yz-current' : ''} onClick={() => { setViewID(id); setSelected(''); }}>
      <PlayerAvatar name={playerName(id, d.players)} avatar={d.players[id]?.avatar} ai={d.players[id]?.ai} size={28} /><span><b>{playerName(id, d.players)}{id === data.playerId && ' · 你'}</b><small>{data.playerData[id].summary.filled}/13 项{d.players[id]?.ai && ' · AI'}</small></span><strong>{data.playerData[id].summary.total}<small> 分</small></strong>
    </button>)}</div><div className="yz-task" role="status"><span><Dices size={16} />{status}</span><small>{d.gameStatus === 'play' ? `第 ${Math.min(13, Math.floor((d.turnNumber - 1) / d.playerOrder.length) + 1)} / 13 轮 · ${d.rollCount} / 3 掷` : '五颗骰子，十三个决定'}</small></div><GameMatchLayout variant="table" preserve actionsSizing="fill"><div className="yz-stage">
      <section className="yz-dice-pane" data-game-layout-region="board" data-game-region-priority="essential" data-game-region-label="棋盘"><header><small>ROLL. KEEP. MAKE IT COUNT.</small><h2>留下你喜欢的。</h2></header>
        <Dice dice={d.dice} held={d.held} disabled={!interactive || d.rollCount === 0 || d.rollCount >= 3} onHold={index => session.submit('game_hold_die', { index })} settled={d.rollCount >= 3} />
        <div className="yz-roll-controls"><span>{d.rollCount === 0 ? '第一掷，五颗一起掷。' : d.rollCount >= 3 ? '骰子落定，选择一项计分。' : d.held.every(Boolean) ? '已全部保留，可计分或松开重掷。' : '点击骰子保留，只重掷未保留的骰子。'}</span><ActionButton variant="primary" disabled={!canRoll} onClick={roll} data-testid="roll-dice"><RefreshCw size={16} />{d.rollCount === 0 ? '掷出第一手' : `再掷一次 (${3 - d.rollCount})`}</ActionButton></div>
        <div className="yz-dice-notes"><img src={bird} alt="原创小骰子向导" /><h3>一点运气，也要一点策略。</h3><p>点击类别先预览，确认之后才入账。每手都可以提前结束。</p><label><input type="checkbox" checked={reduced} onChange={event => setReduced(event.target.checked)} />减少动态效果</label><small>键盘 1–5 留骰 · R 重掷</small></div>
      </section>
      <section className="yz-score-pane" aria-label={`${playerName(viewID, d.players)}的计分卡`} data-game-layout-region="actions" data-game-region-priority="essential" data-game-region-label="当前行动" data-game-scroll-region="yahtzee-actions-1" >
        <header><div><small>YOUR SCORECARD</small><h2>{viewID === data.playerId ? '你的计分卡' : `${playerName(viewID, d.players)}的计分卡`}</h2></div><strong>{player.summary.total}<small> 分</small></strong></header>
        <div className="yz-bonus"><span><Sparkles size={13} />点数区奖励</span><b>{player.summary.upper} / 63{player.summary.upperBonus > 0 && ' · +35'}</b><progress max={63} value={Math.min(63, player.summary.upper)} aria-label="已确认点数区分数" /></div>
        <div className="yz-score-tabs"><GameTabs items={[{ value: 'upper' as const, label: '点数区 6 项' }, { value: 'lower' as const, label: '组合区 7 项' }]} value={section} onChange={setSection} ariaLabel="计分分区" /></div>
        <div className="yz-score-scroll" ref={scoreArea.ref} style={scoreArea.size ? { '--yz-score-row-height': `${Math.max(44,Math.min(64,Math.floor((scoreArea.size.height-2)/(section==='upper'?6:7))))}px` } as CSSProperties : undefined} data-game-score-options tabIndex={0} aria-label="计分选项"><div className="yz-score-mobile"><Scorecard player={player} options={viewID === data.playerId ? d.scoreOptions : []} selected={selected} onSelect={setSelected} disabled={!interactive} section={section} /></div><div className="yz-score-desktop"><Scorecard player={player} options={viewID === data.playerId ? d.scoreOptions : []} selected={selected} onSelect={setSelected} disabled={!interactive} /></div></div>
        <div className="yz-confirm"><div aria-live="polite">{option && viewID === data.playerId ? <><b>{categoryName(option.category)} · {option.score} 分</b><small>{option.yahtzeeBonus ? `五同奖励 +${option.yahtzeeBonus} · ` : ''}{option.upperBonus ? '点数奖励 +35 · ' : ''}确认后结束本手</small></> : <><b>{viewID !== data.playerId ? '查看同桌已确认的分数' : d.rollCount === 0 ? '先掷骰，再选择计分类别' : '选择一项，预览这手得分'}</b><small>总分只包含已确认成绩</small></>}</div>{d.gameStatus === 'end' ? <ActionButton onClick={() => setReview(false)}>返回结算</ActionButton> : <ActionButton variant="primary" disabled={!interactive || !option} onClick={confirm} data-testid="confirm-score">{session.pending ? '确认中…' : '确认计分'}</ActionButton>}</div>
      </section>
    </div></GameMatchLayout>{session.feedback && <div className="yz-play-feedback"><Feedback error>{session.feedback}</Feedback></div>}{dialog === 'zero' && <Dialog title={`将「${categoryName(selected)}」记为 0 分？`} onClose={() => setDialog('')} footer={<><ActionButton onClick={() => setDialog('')}>再想一下</ActionButton><ActionButton variant="danger" disabled={!interactive} onClick={submitScore} data-testid="accept-zero">确认记 0 分</ActionButton></>}><p>确认后这一栏不能改写，本手随即结束。你也可以取消，继续比较其他类别。</p></Dialog>}{dialog === 'rules' && <Dialog title="十三项计分速查" onClose={() => setDialog('')}><div className="yz-quick-rules">{categories.map(c => <p key={c.id}><b>{c.label}</b><span>{c.rule}</span></p>)}<p>点数区达到 63 分获得 35 分。额外五同仅在 Yahtzee 栏为 50 时奖励 100 分；该栏记 0 后仍遵循 Joker 顺序：对应点数栏 → 空组合栏 → 其他空点数栏。</p></div></Dialog>}</div></GameMatchViewport>;
}
