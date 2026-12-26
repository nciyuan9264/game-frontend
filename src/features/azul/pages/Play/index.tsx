import { GameMatchLayout } from '@/components/GameUI/GameMatchLayout';
import { GameMatchViewport } from '@/components/GameUI/GameMatchViewport';
import { GameScrollRegion } from '@/components/GameUI/GameScrollRegion';
import { useGameViewport } from '@/components/GameUI/GameViewport';
import { useEffect, useRef, useState } from 'react';
import { Check, History, ArrowLeft } from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameMatchTopbar } from '@/components/GameUI/GameMatchTopbar';
import { Feedback } from '@/components/GameUI/Panel';
import { useMobileViewport } from '@/features/game-core/hooks/useMobileViewport';
import { PlayerAvatar } from '../../components/AppShell';
import { FactoryOffer, FactoryPicker } from '../../components/FactoryOffer';
import { PlayerBoard } from '../../components/PlayerBoard';
import { Dialog } from '../../components/Dialog';
import { PlayHelp } from '../../components/PlayHelp';
import { RoundReview } from '../../components/RoundReview';
import { RoundScore } from '../../components/RoundScore';
import { OpponentTurn } from '../../components/OpponentTurn';
import { useOpponentWatch } from '../../hooks/useOpponentWatch';
import { playerRoundScore, signedScore } from '../../model/roundScore';
import { AzulLoading } from '../../components/LoadingState';
import { bird, Tile } from '../../components/Artwork';
import type { AzulSession } from '../../hooks/useAzulSession';
import { playerName, type GameSnapshot } from '../../model/session';
import { colorNames, sourceName } from '../../model/types';
import { Results } from '../Results';
import { PlayMotionContext, MotionNumber, usePlayMotion } from '../../components/PlayMotion';
import { PlayEffects } from '../../components/PlayMotion/Effects';
import '../../styles/motion.css';

export function Play({ session, data, onLeave, onStartNextMatch, startNextMatchPending }: { session: AzulSession; data: GameSnapshot; onLeave: () => void; onStartNextMatch: () => void; startNextMatchPending: boolean }) {
  const { isMobile } = useMobileViewport();
  const viewport = useGameViewport();
  const [selection, setSelection] = useState<{ source: number; color: number }>();
  const [row, setRow] = useState<number>();
  const [panel, setPanel] = useState<'source' | 'opponent' | 'history' | 'help' | 'settings'>();
  const [source, setSource] = useState(0); const [opponent, setOpponent] = useState('');
  const [review, setReview] = useState(false);
  const [labels, setLabels] = useState(() => localStorage.getItem('azul-labels') === '1');
  const [reduced, setReduced] = useState(() => localStorage.getItem('azul-reduced') === '1');
  const boardRef = useRef<HTMLDivElement>(null);
  const motionRootRef = useRef<HTMLDivElement>(null);
  const motion = usePlayMotion(data, session.connection.status === 'connected', reduced, motionRootRef);
  const captureMotionOrigin = motion.captureOrigin;
  const scrollRef = useRef<HTMLDivElement>(null);
  const d = data.roomData; const enabled = session.connection.status === 'connected' && !session.pending;
  const myTurn = enabled && d.gameStatus === 'drafting' && d.currentPlayer === data.playerId;
  const turnDeadline = d.gameStatus === 'drafting' && d.currentPlayer === data.playerId ? d.turnDeadline : undefined;
  const watch = useOpponentWatch(data, session.connection.status === 'connected', panel != null);
  const options = d.legalMoves.filter(move => selection && move.source === selection.source && move.color === selection.color);
  const preview = options.find(move => move.row === row);
  const landedAction = motion.ownLanding ? motion.scene?.action : undefined;
  const shownSelection = landedAction ? { source: landedAction.source, color: landedAction.color } : selection;
  const shownPreview = landedAction ? motion.scene?.before.roomData.legalMoves.find(move => move.source === landedAction.source && move.color === landedAction.color && move.row === landedAction.row) : preview;
  const board = data.playerData[data.playerId];
  const compactPlacement = isMobile && viewport.height <= 640 && (!!selection || motion.ownLanding);
  const scrollOwner = () => scrollRef.current?.querySelector<HTMLElement>('[data-game-scroll-region]');
  const resetScroll = () => { const owner = scrollOwner(); if (owner) owner.scrollTop = 0; };
  const reset = () => { setSelection(undefined); setRow(undefined); requestAnimationFrame(resetScroll); };
  useEffect(() => { setSelection(undefined); setRow(undefined); setPanel(current => current === 'source' ? undefined : current); }, [data.seq, session.connection.status]);
  useEffect(() => { const owner = scrollRef.current?.querySelector<HTMLElement>('[data-game-scroll-region]'); if (owner) owner.scrollTop = 0; }, [d.gameStatus, d.round]);
  const confirm = () => { motion.captureOrigin(); if (myTurn && preview) session.submit('game_take_tiles', { source: preview.source, color: preview.color, row: preview.row }); };
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (!myTurn || panel || (event.target instanceof HTMLElement && event.target.closest('input,textarea,select,[role="dialog"]'))) return;
      if (/^[1-5]$/.test(event.key) && selection) { const target = Number(event.key) - 1; if (options.some(move => move.row === target)) { event.preventDefault(); setRow(target); } }
      if (event.key === 'Escape') { event.preventDefault(); reset(); }
      if (event.key === 'Enter' && preview) { event.preventDefault(); captureMotionOrigin(); session.submit('game_take_tiles', { source: preview.source, color: preview.color, row: preview.row }); }
    };
    window.addEventListener('keydown', handle); return () => window.removeEventListener('keydown', handle);
  }, [myTurn, panel, selection, options, preview, session, captureMotionOrigin]);
  const pick = (nextSource: number, color: number) => {
    if (!myTurn) return; setSelection({ source: nextSource, color }); setRow(undefined); setPanel(undefined);
    requestAnimationFrame(resetScroll);
  };
  const selectRow = (target: number) => { if (myTurn && options.some(move => move.row === target)) setRow(target); };
  if (d.gameStatus === 'end' && !review) return <Results data={data} enabled={enabled} rematchPending={startNextMatchPending} onExit={onLeave} onReview={() => setReview(true)} onRematch={onStartNextMatch} />;
  const placement = shownSelection && <section className="az-placement-summary az-action-panel az-action-selected" aria-label="拿砖与落位预览">
    <header><Tile color={shownSelection.color} /><div><small>{sourceName(shownSelection.source)}</small><h2>{colorNames[shownSelection.color]} ×{landedAction?.count ?? options[0]?.count}</h2></div><button type="button" className="az-reselect" disabled={motion.ownLanding} onClick={reset}><ArrowLeft size={14} />重选花砖</button></header>
    <div className="az-impact"><span><small>本次放入</small><b>{shownPreview ? `${shownPreview.placed} 块` : '—'}</b></span><span><small>上墙预估</small><b>{shownPreview ? `+${shownPreview.points} 分` : '—'}</b></span><span><small>新增地板</small><b>{shownPreview ? `−${shownPreview.penalty} 分` : '—'}</b></span></div>
  </section>;
  const action = <section className="az-action-panel az-confirm-only" data-azul-final-action={d.gameStatus === 'end' || undefined} aria-label={d.gameStatus === 'end' ? '结算入口' : '当前操作预览'}>
    {d.gameStatus === 'round_result' ? <ActionButton variant="primary" disabled={!enabled} onClick={() => session.submit('game_next_round')}>开始下一轮</ActionButton>
      : d.gameStatus === 'end' ? <ActionButton variant="primary" onClick={() => setReview(false)}>返回结算</ActionButton>
        : d.gameStatus === 'waiting' ? <ActionButton disabled>等待同桌进入</ActionButton>
          : !myTurn ? <ActionButton disabled>等待下一手</ActionButton>
            : <ActionButton variant="primary" disabled={!preview || !myTurn} onClick={confirm}>{selection && <Check size={17} />}{!selection ? '先选择一组花砖' : preview ? row === -1 ? '确认放入地板行' : `确认拿砖 · 第 ${(row ?? 0) + 1} 行` : '选择一条花纹行'}</ActionButton>}
  </section>;
  const reviewPhase = d.gameStatus === 'round_result' || d.gameStatus === 'end';
  return <PlayMotionContext.Provider value={{ enabled: motion.enabled, roundKey: `${data.matchID}:${d.round}`, roundScene: motion.roundScene, scoreFrame: motion.scoreFrame, showBoard: motion.showBoard }}><GameMatchViewport actions={isMobile ? <div className="az-mobile-action">{action}</div> : undefined} topbar={<GameMatchTopbar
    onBack={onLeave} backLabel="离开牌桌" kicker={`第 ${d.round} 轮`} title={data.roomID}
    deadline={d.gameStatus === 'round_result' ? d.transitionDeadline : turnDeadline}
    actions={[{ id: 'rules', label: '玩法说明', onAction: () => setPanel('help') }, { id: 'settings', label: '显示设置', onAction: () => setPanel('settings') }]}
  />}><div ref={motionRootRef} className={`az-play ${selection || motion.ownLanding ? 'az-play-selecting' : ''} ${reviewPhase ? 'az-play-review' : ''} ${!motion.enabled ? 'az-reduced' : 'az-motion-enabled'}`} data-player-count={d.playerOrder.length} data-game-play-content data-game-match-flow="column">
    {session.feedback && <Feedback error>{session.feedback}</Feedback>}
    {!reviewPhase && <div className="az-player-strip" data-game-match-peer>{d.playerOrder.map(id => <button key={id} type="button" className={id === d.currentPlayer ? 'az-current' : ''} onClick={() => { setOpponent(id); setPanel('opponent'); }} aria-label={`查看${playerName(id, d.players)}的墙面`}>
      {!(compactPlacement && d.playerOrder.length >= 3) && <PlayerAvatar name={playerName(id, d.players)} avatar={d.players[id]?.avatar} ai={d.players[id]?.ai} size={compactPlacement ? 24 : 30} />}
      <span title={playerName(id, d.players)}>{compactPlacement && d.playerOrder.length >= 3 && id === data.playerId ? '你' : <>{playerName(id, d.players)}{id === data.playerId && ' · 你'}</>}<small>{playerRoundScore(d, id) ? `本轮预计 ${signedScore(playerRoundScore(d, id)!.delta)}` : id === d.currentPlayer ? '正在构思' : '同桌工匠'}</small></span><b className="az-player-score" data-azul-score-player={id}><MotionNumber value={data.playerData[id]?.score ?? 0} identity={id} /> 分</b></button>)}</div>}
    <GameMatchLayout variant="board-with-sidebar" preserve><div className="az-play-grid" data-game-match-body>
      <div className="az-workspace" ref={scrollRef} data-game-layout-region="board" data-game-region-priority="essential" data-game-region-label="棋盘">
        {reviewPhase ? <RoundReview key={`${d.round}-${d.gameStatus}`} data={data} labels={labels} finalReview={d.gameStatus === 'end'} initialBoardOpen={!isMobile || viewport.height >= 761} onInspectPlayer={id => { setOpponent(id); setPanel('opponent'); }} />
          : <GameScrollRegion name={isMobile ? selection || motion.ownLanding ? 'azul-placement-board' : 'azul-tile-sources' : 'azul-table'} aria-label={selection || motion.ownLanding ? '花纹行与地板操作区' : '牌桌操作区'} className="az-table-scroll"><div className="az-table-content" data-game-match-group>
            {(!isMobile || !selection && !motion.ownLanding && d.gameStatus === 'drafting') && <FactoryOffer factories={d.factories} center={d.center} firstAvailable={d.firstAvailable} selection={selection} enabled={myTurn} mobile={isMobile} onPick={pick} onInspect={index => { setSource(index); setPanel('source'); }} />}
            {d.gameStatus === 'waiting' && <AzulLoading title="工匠们正在入场。" description="正在同步这一局的花砖与棋盘" />}
            {board && (!isMobile || !!selection || motion.ownLanding) && <div ref={boardRef} className="az-personal-board">{placement}<RoundScore data={data} playerID={data.playerId} /><PlayerBoard board={board} playerID={data.playerId} name="你" selection={motion.ownLanding ? undefined : preview} observedAction={landedAction} onRow={myTurn && selection ? selectRow : undefined} legalRows={options.map(move => move.row)} labels={labels} /></div>}
          </div></GameScrollRegion>}
      </div>
      <aside data-game-layout-region="actions" data-game-region-priority="essential" data-game-region-label="当前行动" data-game-scroll-region="azul-actions-1" aria-label="当前行动">{action}
        {!reviewPhase && <><section className="az-activity"><h2>牌桌动态 <button aria-label="打开完整牌桌动态" onClick={() => setPanel('history')}><History size={18} /></button></h2>{d.activityLog.slice(-4).reverse().map(log => <p key={log.id}>{playerName(log.playerID, d.players)} · {sourceName(log.source)}拿了 {log.count} 块{colorNames[log.color]} → {log.row < 0 ? '地板行' : `第 ${log.row + 1} 行`}{log.automatic && ' · 自动'}</p>)}{!d.activityLog.length && <p>花砖刚刚铺开。你的第一手，会从哪里开始？</p>}</section><div className="az-bird-tip"><img src={bird} alt="原创瓷燕向导" /><p>拿得多，不一定得分多。刚好填满，才是真的巧。</p></div></>}
      </aside>
    </div></GameMatchLayout>
    {watch.playerID && !motion.ownLanding && <OpponentTurn data={data} playerID={watch.playerID} labels={labels} onClose={watch.close} />}
    {panel === 'help' && <PlayHelp onClose={() => setPanel(undefined)} />}{panel && panel !== 'help' && <Dialog title={panel === 'source' ? sourceName(source) : panel === 'opponent' ? '同桌的作品' : panel === 'history' ? '牌桌动态' : panel === 'settings' ? '显示设置' : '拿整组，放一行'} eyebrow="AZULEJO ATELIER" onClose={() => setPanel(undefined)}>
      {panel === 'source' && <FactoryPicker source={source} tiles={source < 0 ? d.center : d.factories[source]} onPick={pick} />}
      {panel === 'opponent' && data.playerData[opponent] && <><RoundScore data={data} playerID={opponent} /><PlayerBoard board={data.playerData[opponent]} playerID={opponent} motionMoves={d.roundResults[opponent]?.moves} name={playerName(opponent, d.players)} labels={labels} /></>}
      {panel === 'history' && <div className="az-log">{d.activityLog.map(log => <p key={log.id}>第 {log.round} 轮 · {playerName(log.playerID, d.players)} · {sourceName(log.source)} / {colorNames[log.color]} ×{log.count} → {log.row < 0 ? '地板' : `第 ${log.row + 1} 行`}{log.automatic && ' · 自动操作'}</p>)}</div>}
      {panel === 'settings' && <div className="az-settings"><label><input type="checkbox" checked={labels} onChange={event => { setLabels(event.target.checked); localStorage.setItem('azul-labels', event.target.checked ? '1' : '0'); }} />显示花砖色名</label><label><input type="checkbox" checked={reduced} onChange={event => { setReduced(event.target.checked); localStorage.setItem('azul-reduced', event.target.checked ? '1' : '0'); }} />减少动效</label></div>}

    </Dialog>}
    <PlayEffects scene={motion.scene} rootRef={motionRootRef} enabled={motion.enabled} onDone={motion.finish} onScore={motion.setVisualScore} />
  </div></GameMatchViewport></PlayMotionContext.Provider>;
}
