import { GameMatchLayout } from '@/components/GameUI/GameMatchLayout';
import { GameMatchViewport } from '@/components/GameUI/GameMatchViewport';
import { GameScrollRegion } from '@/components/GameUI/GameScrollRegion';
import { useGameViewport } from '@/components/GameUI/GameViewport';
import { useEffect, useRef, useState } from 'react';
import { Check, History } from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameMatchTopbar } from '@/components/GameUI/GameMatchTopbar';
import { Feedback } from '@/components/GameUI/Panel';
import { useMobileViewport } from '@/features/game-core/hooks/useMobileViewport';
import { FactoryOffer, FactoryPicker } from '../../components/FactoryOffer';
import { PlayerBoard } from '../../components/PlayerBoard';
import { Dialog } from '../../components/Dialog';
import { PlayHelp } from '../../components/PlayHelp';
import { RoundReview } from '../../components/RoundReview';
import { OpponentTurn } from '../../components/OpponentTurn';
import { useOpponentWatch } from '../../hooks/useOpponentWatch';
import { AzulLoading } from '../../components/LoadingState';
import { bird } from '../../components/Artwork';
import type { AzulSession } from '../../hooks/useAzulSession';
import { playerName, type GameSnapshot } from '../../model/session';
import { colorNames, sourceName } from '../../model/types';
import { Results } from '../Results';
import { PlayMotionContext, usePlayMotion } from '../../components/PlayMotion';
import { PlayEffects } from '../../components/PlayMotion/Effects';
import { PlayerStrip } from '../../components/PlayerStrip';
import { TurnSummary } from '../../components/TurnSummary';
import { ObservePreference, observePreferenceKey } from '../../components/ObservePreference';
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
  const [autoObserve, setAutoObserve] = useState(() => localStorage.getItem(observePreferenceKey) === '1');
  const changeAutoObserve = (value: boolean) => { setAutoObserve(value); localStorage.setItem(observePreferenceKey, value ? '1' : '0'); };
  const [reduced, setReduced] = useState(() => localStorage.getItem('azul-reduced') === '1');
  const boardRef = useRef<HTMLDivElement>(null);
  const motionRootRef = useRef<HTMLDivElement>(null);
  const motion = usePlayMotion(data, session.connection.status === 'connected', reduced, motionRootRef, !panel && autoObserve || panel === 'opponent' && opponent === data.roomData.lastAction?.playerID);
  const captureMotionOrigin = motion.captureOrigin;
  const scrollRef = useRef<HTMLDivElement>(null);
  const d = data.roomData; const enabled = session.connection.status === 'connected' && !session.pending;
  const myTurn = enabled && d.gameStatus === 'drafting' && d.currentPlayer === data.playerId;
  const turnDeadline = d.gameStatus === 'drafting' && d.currentPlayer === data.playerId ? d.turnDeadline : undefined;
  const watch = useOpponentWatch(data, session.connection.status === 'connected' && autoObserve, panel != null);
  const options = d.legalMoves.filter(move => selection && move.source === selection.source && move.color === selection.color);
  const preview = options.find(move => move.row === row);
  const landedAction = motion.ownLanding ? motion.scene?.action : undefined;
  const shownSelection = landedAction ? { source: landedAction.source, color: landedAction.color } : selection;
  const shownPreview = landedAction ? motion.scene?.before.roomData.legalMoves.find(move => move.source === landedAction.source && move.color === landedAction.color && move.row === landedAction.row) : preview;
  const board = data.playerData[data.playerId];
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
    if (!myTurn) return; motion.capturePick(nextSource, color); setSelection({ source: nextSource, color }); setRow(undefined); setPanel(undefined);
    requestAnimationFrame(resetScroll);
  };
  const selectRow = (target: number) => { if (myTurn && options.some(move => move.row === target)) setRow(target); };
  const endingActor = d.lastAction && d.players[d.lastAction.playerID]?.ai && (d.gameStatus === 'round_result' || d.gameStatus === 'end') && (!panel && autoObserve && watch.playerID === d.lastAction.playerID || panel === 'opponent' && opponent === d.lastAction.playerID) ? d.lastAction.playerID : undefined;
  if (d.gameStatus === 'end' && !review && !motion.scene?.roundEnding && !endingActor) return <Results data={data} enabled={enabled} rematchPending={startNextMatchPending} onExit={onLeave} onReview={() => setReview(true)} onRematch={onStartNextMatch} />;
  const placement = shownSelection && <TurnSummary data={data} playerID={data.playerId} selection={shownSelection}
    count={landedAction?.count ?? options[0]?.count} preview={shownPreview} onReset={reset} resetDisabled={motion.ownLanding} className="az-placement-summary" />;
  const humans = d.playerOrder.filter(id => !d.players[id]?.ai);
  const nextRoundReady = d.gameStatus === 'round_result' && d.players[data.playerId]?.ready === true;
  const artworkPlayer = panel === 'opponent' ? opponent : !panel && autoObserve && !motion.ownLanding ? motion.scene?.roundEnding ? motion.scene.action?.playerID : endingActor ?? (d.gameStatus === 'drafting' ? watch.playerID : undefined) : undefined;
  const closeArtwork = () => { setPanel(undefined); watch.close(); };
  const action = <section className="az-action-panel az-confirm-only" data-azul-final-action={d.gameStatus === 'end' || undefined} aria-label={d.gameStatus === 'end' ? '结算入口' : '当前操作预览'}>
    {d.gameStatus === 'round_result' ? <ActionButton variant="primary" disabled={!enabled || nextRoundReady || !humans.includes(data.playerId)} onClick={() => session.submit('game_next_round')}>{nextRoundReady ? '已确认，等待同桌' : '开始下一轮'}</ActionButton>
      : d.gameStatus === 'end' ? <ActionButton variant="primary" onClick={() => setReview(false)}>返回结算</ActionButton>
        : d.gameStatus === 'waiting' ? <ActionButton disabled>等待同桌进入</ActionButton>
          : !myTurn ? <ActionButton disabled>等待下一手</ActionButton>
            : <ActionButton variant="primary" disabled={!preview || !myTurn} onClick={confirm}>{selection && <Check size={17} />}{!selection ? '先选择一组花砖' : preview ? row === -1 ? '确认放入地板行' : `确认拿砖 · 第 ${(row ?? 0) + 1} 行` : '选择一条花纹行'}</ActionButton>}
  </section>;
  const reviewPhase = d.gameStatus === 'round_result' || d.gameStatus === 'end';
  return <PlayMotionContext.Provider value={{ enabled: motion.enabled, roundKey: `${data.matchID}:${d.round}`, roundScene: motion.roundScene, scoreFrame: motion.scoreFrame, scene: motion.scene, takePhase: motion.takePhase, showBoard: motion.showBoard }}><GameMatchViewport actions={isMobile ? <div className="az-mobile-action">{action}</div> : undefined} topbar={<GameMatchTopbar
    onBack={onLeave} backLabel="离开牌桌" kicker={`第 ${d.round} 轮`} title={data.roomID}
    deadline={turnDeadline}
    actions={[{ id: 'rules', label: '玩法说明', onAction: () => setPanel('help') }, { id: 'settings', label: '显示设置', onAction: () => setPanel('settings') }]}
  />}><div ref={motionRootRef} className={`az-play ${selection || motion.ownLanding ? 'az-play-selecting' : ''} ${reviewPhase ? 'az-play-review' : ''} ${!motion.enabled ? 'az-reduced' : 'az-motion-enabled'}`} data-player-count={d.playerOrder.length} data-game-play-content data-game-match-flow="column">
    {session.feedback && <Feedback error>{session.feedback}</Feedback>}
    {!reviewPhase && <PlayerStrip data={data} compact={isMobile && viewport.height <= 640} reduced={!motion.enabled}
      onOpen={id => { setOpponent(id); setPanel('opponent'); }} />}
    <GameMatchLayout variant="board-with-sidebar" preserve><div className="az-play-grid" data-game-match-body>
      <div className="az-workspace" ref={scrollRef} data-game-layout-region="board" data-game-region-priority="essential" data-game-region-label="棋盘">
        {reviewPhase ? <RoundReview key={`${d.round}-${d.gameStatus}`} data={data} labels={labels} finalReview={d.gameStatus === 'end'} initialBoardOpen onInspectPlayer={id => { setOpponent(id); setPanel('opponent'); }} />
          : <GameScrollRegion name={isMobile ? selection || motion.ownLanding ? 'azul-placement-board' : 'azul-tile-sources' : 'azul-table'} aria-label={selection || motion.ownLanding ? '花纹行与地板操作区' : '工坊供应与个人作品'} className="az-table-scroll"><div className="az-table-content" data-game-match-group>
            {board && (d.gameStatus === 'drafting' || !isMobile) && <div ref={boardRef} className="az-personal-board"><PlayerBoard board={board} playerID={data.playerId} name="你" selection={motion.ownLanding ? undefined : preview} observedAction={landedAction} onRow={myTurn && selection ? selectRow : undefined} legalRows={options.map(move => move.row)} labels={labels} />{placement}</div>}
            {(!isMobile || !selection && !motion.ownLanding && d.gameStatus === 'drafting') && <FactoryOffer factories={d.factories} center={d.center} firstAvailable={d.firstAvailable} selection={selection} enabled={myTurn} mobile={isMobile} onPick={pick} onInspect={index => { setSource(index); setPanel('source'); }} />}
            {d.gameStatus === 'waiting' && <AzulLoading title="工匠们正在入场。" description="正在同步这一局的花砖与棋盘" />}
          </div></GameScrollRegion>}
      </div>
      <aside data-game-layout-region="actions" data-game-region-priority="essential" data-game-region-label="当前行动" data-game-scroll-region="azul-actions-1" aria-label="当前行动">{action}
        {!reviewPhase && <><section className="az-activity"><h2>牌桌动态 <button aria-label="打开完整牌桌动态" onClick={() => setPanel('history')}><History size={18} /></button></h2>{d.activityLog.slice(-4).reverse().map(log => <p key={log.id}>{playerName(log.playerID, d.players)} · {sourceName(log.source)}拿了 {log.count} 块{colorNames[log.color]} → {log.row < 0 ? '地板行' : `第 ${log.row + 1} 行`}{log.automatic && ' · 自动'}</p>)}{!d.activityLog.length && <p>花砖刚刚铺开。你的第一手，会从哪里开始？</p>}</section><div className="az-bird-tip"><img src={bird} alt="原创瓷燕向导" /><p>拿得多，不一定得分多。刚好填满，才是真的巧。</p></div></>}
      </aside>
    </div></GameMatchLayout>
    {artworkPlayer && <OpponentTurn data={data} playerID={artworkPlayer} labels={labels} onClose={closeArtwork} autoObserve={autoObserve} onAutoObserve={changeAutoObserve} manual={panel === 'opponent'} />}
    {panel === 'help' && <PlayHelp onClose={() => setPanel(undefined)} />}{panel && panel !== 'help' && panel !== 'opponent' && <Dialog title={panel === 'source' ? sourceName(source) : panel === 'history' ? '牌桌动态' : panel === 'settings' ? '显示设置' : '拿整组，放一行'} eyebrow="AZULEJO ATELIER" onClose={() => setPanel(undefined)} contentLayout={panel === 'settings' ? 'stack' : 'default'}>
      {panel === 'source' && <FactoryPicker source={source} tiles={source < 0 ? d.center : d.factories[source]} onPick={pick} />}
      {panel === 'history' && <div className="az-log">{d.activityLog.map(log => <p key={log.id}>第 {log.round} 轮 · {playerName(log.playerID, d.players)} · {sourceName(log.source)} / {colorNames[log.color]} ×{log.count} → {log.row < 0 ? '地板' : `第 ${log.row + 1} 行`}{log.automatic && ' · 自动操作'}</p>)}</div>}
      {panel === 'settings' && <div className="az-settings"><ObservePreference enabled={autoObserve} onChange={changeAutoObserve} /><label><input type="checkbox" checked={labels} onChange={event => { setLabels(event.target.checked); localStorage.setItem('azul-labels', event.target.checked ? '1' : '0'); }} />显示花砖色名</label><label><input type="checkbox" checked={reduced} onChange={event => { setReduced(event.target.checked); localStorage.setItem('azul-reduced', event.target.checked ? '1' : '0'); }} />减少动效</label></div>}

    </Dialog>}
    <PlayEffects scene={motion.scene} rootRef={motionRootRef} enabled={motion.enabled} onDone={motion.finish} onScore={motion.setVisualScore} onTakeStage={motion.setTakeStage} />
  </div></GameMatchViewport></PlayMotionContext.Provider>;
}
