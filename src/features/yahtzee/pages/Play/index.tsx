import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { GameMatchLayout } from '@/components/GameUI/GameMatchLayout';
import { GameMatchViewport } from '@/components/GameUI/GameMatchViewport';
import { useGameSurfaceViewport } from '@/components/GameUI/GameViewport';
import { GameMatchTopbar } from '@/components/GameUI/GameMatchTopbar';
import { GameTabs } from '@/components/GameUI/GameTabs';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { playGameSound } from '@/components/GameUI/GameAudio';
import { Feedback } from '@/components/GameUI/Panel';
import { PlayerAvatar } from '../../components/AppShell';
import { PlayDice } from '../../components/PlayDice';
import { PlayParticles } from '../../components/PlayEffects/Particles';
import { ScoreMoment } from '../../components/PlayEffects/ScoreMoment';
import { useGameplayEffects } from '../../components/PlayEffects/useGameplayEffects';
import '../../components/PlayEffects/index.css';
import { Dialog } from '../../components/Dialog';
import { ScoreOptions } from '../../components/ScoreOptions';
import { PlayerRail } from '../../components/PlayerRail';
import { MatchActions } from '../../components/MatchActions';
import { bird } from '../../components/Artwork';
import type { YahtzeeSession } from '../../hooks/useYahtzeeSession';
import { playerName, type GameSnapshot } from '../../model/session';
import { categories, categoryName } from '../../model/types';
import { Results } from '../Results';

type PlayDialog = '' | 'zero' | 'rules' | 'player';
export function Play({ session, data, onLeave, onStartNextMatch, startNextMatchPending }: {
  session: YahtzeeSession; data: GameSnapshot; onLeave: () => void;
  onStartNextMatch: () => void; startNextMatchPending: boolean;
}) {
  const d = data.roomData;
  const viewport = useGameSurfaceViewport();
  const mobile = viewport.width < 768;
  const density = viewport.height <= 640 ? 'compact' : viewport.height <= 760 ? 'regular' : 'tall';
  const [selected, setSelected] = useState('');
  const [rollEpoch, setRollEpoch] = useState(0);
  const [section, setSection] = useState<'upper' | 'lower'>('upper');
  const [viewID, setViewID] = useState(data.playerId);
  const [dialog, setDialog] = useState<PlayDialog>('');
  const [dialogPlayerID, setDialogPlayerID] = useState(data.playerId);
  const [review, setReview] = useState(false);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(preference.matches);
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);
  const feel = useGameplayEffects(data, reduced);
  const enabled = session.connection.status === 'connected' && !session.pending;
  const myTurn = d.gameStatus === 'play' && d.currentPlayer === data.playerId;
  const ownCard = viewID === data.playerId;
  const interactive = enabled && myTurn && ownCard;
  const option = d.scoreOptions.find(item => item.category === selected);
  const player = data.playerData[viewID] ?? data.playerData[data.playerId];
  const signature = `${data.matchID}:${d.turnNumber}:${d.phaseVersion}`;
  useEffect(() => { setSelected(''); setDialog(current => current === 'zero' ? '' : current); }, [signature]);
  const submitScore = () => { if (interactive && option && session.submit('game_score', { category: option.category })) setDialog(''); };
  const confirm = () => { if (!interactive || !option) return; if (option.score === 0) setDialog('zero'); else submitScore(); };
  const roll = () => { if (session.submit('game_roll_dice')) { feel.rollAudio(); setRollEpoch(value => value + 1); } };
  const hold = (index: number) => { if (session.submit('game_hold_die', { index })) playGameSound('yahtzee-hold'); };
  const canRoll = interactive && d.rollCount < 3 && !d.held.every(Boolean);
  const openPlayer = (id: string) => { setDialogPlayerID(id); setDialog('player'); };
  const showCard = (id: string) => { setViewID(id); setSelected(''); setDialog(''); };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (dialog || !interactive || event.ctrlKey || event.metaKey || event.altKey || event.repeat || (event.target as HTMLElement).closest('input,textarea,select,[contenteditable=true]')) return;
      if (/^[1-5]$/.test(event.key) && d.rollCount > 0 && d.rollCount < 3) { event.preventDefault(); hold(Number(event.key) - 1); }
      if (event.key.toLowerCase() === 'r' && canRoll) { event.preventDefault(); roll(); }
      if (event.key === 'Enter' && !(event.target as HTMLElement).closest('button,a') && option) { event.preventDefault(); confirm(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  if (d.gameStatus === 'end' && data.result && !review) return <Results data={data} onExit={onLeave} onReview={() => setReview(true)} onRematch={onStartNextMatch} enabled={enabled} rematchPending={startNextMatchPending} />;

  const currentName = playerName(d.currentPlayer, d.players);
  const round = Math.min(13, Math.floor((d.turnNumber - 1) / d.playerOrder.length) + 1);
  const mode = d.gameStatus === 'end' ? 'ended' : myTurn && !ownCard ? 'review' : myTurn ? 'turn' : 'waiting';
  const dialogPlayer = d.players[dialogPlayerID];
  const dialogScore = data.playerData[dialogPlayerID];
  const railPlayers = d.playerOrder.map(id => ({ id, name: playerName(id, d.players), avatar: d.players[id]?.avatar,
    ai: d.players[id]?.ai, total: data.playerData[id].summary.total, filled: data.playerData[id].summary.filled }));

  return <GameMatchViewport variant="table" className="yz-match" topbar={
    <GameMatchTopbar onBack={onLeave} backLabel="离开当前牌桌" kicker="YAHTZEE · 房间号" title={data.roomID}
      deadline={d.gameStatus === 'play' ? d.turnDeadline : undefined}
      actions={[{ id: 'rules', label: '计分快速参考', onAction: () => setDialog('rules') }]} />
  } actions={
    <MatchActions mode={mode} density={density} option={option} rollCount={d.rollCount} interactive={interactive} canRoll={canRoll}
      rolling={session.pending?.type === 'game_roll_dice'} scoring={session.pending?.type === 'game_score'} currentName={currentName}
      onRoll={roll} onConfirm={confirm} onOwnCard={() => showCard(data.playerId)} onCurrentPlayer={() => openPlayer(d.currentPlayer)} onCloseReview={() => setReview(false)} />
  }>
    <div ref={feel.root} className={`yz-play ${reduced ? 'yz-reduced' : ''}`} data-game-play-content data-yz-density={density}>
      <PlayerRail players={railPlayers} ownID={data.playerId} currentID={d.gameStatus === 'play' ? d.currentPlayer : ''} density={density} reduced={reduced} onOpen={openPlayer} scoreEvent={d.gameStatus === 'play' ? feel.moment : undefined} />
      <GameMatchLayout variant="table" preserve actionsSizing="fill"><div className="yz-stage" data-game-match-body>
        <section className="yz-dice-pane" data-game-layout-region="board" data-game-region-priority="essential" data-game-region-label="骰子舞台" aria-label="当前骰子" data-game-match-surface>
          <header className="yz-turn-heading"><h2>{d.gameStatus === 'waiting' ? '正在同步牌桌' : d.gameStatus === 'end' ? '本局已完成' : myTurn ? '轮到你了' : `${currentName}的回合`}</h2><span>第 <b>{round}</b> / 13 轮</span></header>
          <PlayDice dice={d.dice} held={d.held} rollCount={d.rollCount} turnKey={`${data.matchID}:${d.turnNumber}`} requestEpoch={rollEpoch} reduced={reduced} onLand={feel.onLand} disabled={!interactive || d.rollCount === 0 || d.rollCount >= 3}
            onHold={hold} settled={d.rollCount >= 3} />
          <div className="yz-dice-tip"><span>{!myTurn ? '等待对方完成本轮' : d.rollCount === 0 ? '掷出五颗骰子，开始这一手' : d.rollCount >= 3 ? '骰子已落定，选择计分项' : '点击骰子保留'}</span>
            <span>{myTurn ? <>还可掷 <b>{3 - d.rollCount}</b> 次</> : '正在思考'}</span></div>
          {feel.moment && d.gameStatus === 'play' && <ScoreMoment event={feel.moment} />}
          <div className="yz-dice-notes"><img src={bird} alt="原创小骰子向导" /><p>每一掷，都有新的选择。</p>
            <small>键盘 1–5 留骰 · R 重掷</small></div>
        </section>
        <section className="yz-score-pane" aria-label={`${playerName(viewID, d.players)}的计分卡`} data-game-layout-region="actions" data-game-region-priority="essential" data-game-region-label="计分卡片">
          <header className="yz-sheet-heading"><h2>{myTurn && ownCard ? mobile ? section === 'upper' ? '选一个点数计分' : '选一个组合计分' : '选择计分项' : ownCard ? '你的计分卡' : `${playerName(viewID, d.players)}的计分卡`}</h2><span>{mobile ? `上区 ${player.summary.upper} / 63${player.summary.upperBonus > 0 ? ' · +35' : ''}` : interactive && d.rollCount > 0 ? '本次可得' : '已确认成绩'}</span></header>
          <div className="yz-score-tabs" data-yz-section={section}><GameTabs items={[{ value: 'upper' as const, label: '点数区 6 项' }, { value: 'lower' as const, label: '组合区 7 项' }]}
            value={section} onChange={setSection} ariaLabel="计分分区" /></div>
          <ScoreOptions player={player} options={ownCard ? d.scoreOptions : []} selected={selected} section={section}
            onSelect={category => { feel.select(category); setSelected(category); }} disabled={!interactive} showUnavailable={myTurn && ownCard && d.rollCount > 0} />
          <div className="yz-bonus"><span><Sparkles size={12} />上区 {player.summary.upper} / 63</span><span>{player.summary.upperBonus > 0 ? '奖励 +35' : '满 63 分奖励 +35'}</span></div>
        </section>
      </div></GameMatchLayout>
      {d.gameStatus === 'play' && <PlayParticles ref={feel.particles} reduced={reduced} />}
      {session.feedback && <div className="yz-play-feedback"><Feedback error>{session.feedback}</Feedback></div>}
      {dialog === 'zero' && <Dialog title={`将「${categoryName(selected)}」记为 0 分？`} onClose={() => setDialog('')}
        footer={<><ActionButton onClick={() => setDialog('')}>再想一下</ActionButton><ActionButton variant="danger" disabled={!interactive} onClick={submitScore} data-click-sound="false" data-testid="accept-zero">确认记 0 分</ActionButton></>}>
        <p>确认后这一栏不能改写，本手随即结束。你也可以取消，继续比较其他类别。</p>
      </Dialog>}
      {dialog === 'rules' && <Dialog title="十三项计分速查" onClose={() => setDialog('')}><div className="yz-quick-rules">{categories.map(category => <p key={category.id}><b>{category.label}</b><span>{category.rule}</span></p>)}
        <p>点数区达到 63 分获得 35 分。额外五同仅在 Yahtzee 栏为 50 时奖励 100 分；该栏记 0 后仍遵循 Joker 顺序：对应点数栏 → 空组合栏 → 其他空点数栏。</p></div>
      </Dialog>}
      {dialog === 'player' && dialogPlayer && dialogScore && <Dialog title={playerName(dialogPlayerID, d.players)} eyebrow="PLAYER AT THE TABLE" onClose={() => setDialog('')}
        footer={<><ActionButton onClick={() => setDialog('')}>回到对局</ActionButton><ActionButton variant="primary" onClick={() => showCard(dialogPlayerID)}>查看计分卡</ActionButton></>}>
        <div className="yz-player-detail"><PlayerAvatar name={playerName(dialogPlayerID, d.players)} avatar={dialogPlayer.avatar} ai={dialogPlayer.ai} size={56} />
          <p>{dialogPlayerID === data.playerId ? '这是你的席位' : dialogPlayer.ai ? 'AI 玩家' : '真人玩家'} · {d.gameStatus === 'end' ? '本局已完成' : d.gameStatus === 'play' && dialogPlayerID === d.currentPlayer ? '当前回合' : '等待下一回合'}</p>
          <strong>{dialogScore.summary.total}<small>分</small></strong><span>已记录 {dialogScore.summary.filled} / 13 项</span>
          <dl><div><dt>点数区</dt><dd>{dialogScore.summary.upper}</dd></div><div><dt>组合区</dt><dd>{dialogScore.summary.lower}</dd></div>
            <div><dt>上区奖励</dt><dd>{dialogScore.summary.upperBonus}</dd></div><div><dt>额外五同</dt><dd>{dialogScore.summary.yahtzeeBonus}</dd></div></dl>
        </div>
      </Dialog>}
    </div>
  </GameMatchViewport>;
}
