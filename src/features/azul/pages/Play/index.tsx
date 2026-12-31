import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameBoardActionLayout } from '@/components/GameUI/GameBoardActionLayout';
import { GameMatchViewport } from '@/components/GameUI/GameMatchViewport';
import { GameMatchTopbar } from '@/components/GameUI/GameMatchTopbar';
import { GameScrollRegion } from '@/components/GameUI/GameScrollRegion';
import { Feedback } from '@/components/GameUI/Panel';
import { useMobileViewport } from '@/features/game-core/hooks/useMobileViewport';
import { PlayerStrip } from '../../components/PlayerStrip';
import { useGameViewport } from '@/components/GameUI/GameViewport';
import { FactoryOffer, FactoryPicker } from '../../components/FactoryOffer';
import { PlayerBoard } from '../../components/PlayerBoard';
import { RoundReview } from '../../components/RoundReview';
import { Dialog } from '../../components/Dialog';
import { PlayHelp } from '../../components/PlayHelp';
import { ObservePreference } from '../../components/ObservePreference';
import { AzulLoading } from '../../components/LoadingState';
import { Tile } from '../../components/Artwork';
import { PlayMotionContext, usePlayMotion } from '../../components/PlayMotion';
import { PlayEffects } from '../../components/PlayMotion/Effects';
import { PLAYBACK_RATE } from '../../components/PlayMotion/model';
import { ArtworkTransition } from '../../components/ArtworkTransition';
import { useFinalEntrance } from '../../hooks/useFinalEntrance';
import type { AzulSession } from '../../hooks/useAzulSession';
import { playerName, type GameSnapshot } from '../../model/session';
import { colorNames, sourceName } from '../../model/types';
import { Results } from '../Results';
import '../../styles/motion.css';

const observePreferenceKey = 'azul-auto-observe';
const actionBudget = { normal: 60, compact: 60 };

interface PlayProps {
  session: AzulSession;
  data: GameSnapshot;
  onLeave: () => void;
  onStartNextMatch: () => void;
  startNextMatchPending: boolean;
}

export function Play({ session, data, onLeave, onStartNextMatch, startNextMatchPending }: PlayProps) {
  const { isMobile } = useMobileViewport();
  const viewport = useGameViewport();
  const [selection, setSelection] = useState<{ source: number; color: number }>();
  const [row, setRow] = useState<number>();
  const [panel, setPanel] = useState<'sources' | 'source' | 'history' | 'help' | 'settings'>();
  const [source, setSource] = useState(0);
  const [manualView, setManualView] = useState<{ playerID: string; turnKey: string }>();
  const [review, setReview] = useState(false);
  const [labels, setLabels] = useState(() => localStorage.getItem('azul-labels') === '1');
  const [reduced, setReduced] = useState(() => localStorage.getItem('azul-reduced') === '1');
  const [autoObserve, setAutoObserve] = useState(() => localStorage.getItem(observePreferenceKey) !== '0');
  const motionRootRef = useRef<HTMLDivElement>(null);
  const d = data.roomData;
  const turnKey = `${data.matchID}:${d.round}:${d.gameStatus}:${d.turnNumber}:${d.currentPlayer}:${d.lastAction?.id ?? 0}`;
  // Manual inspection lasts for this turn; ordinary syncs preserve it.
  const manualPlayer = !autoObserve || manualView?.turnKey === turnKey ? manualView?.playerID : undefined;
  const enabled = session.connection.status === 'connected' && !session.pending;
  const motion = usePlayMotion(data, session.connection.status === 'connected', reduced, motionRootRef,
    !panel && (autoObserve && !manualPlayer || manualPlayer === d.lastAction?.playerID));
  const lastStatus = useRef(d.gameStatus);
  const pendingEnd = d.gameStatus === 'end' && lastStatus.current === 'drafting' && motion.enabled;
  useLayoutEffect(() => { lastStatus.current = d.gameStatus; }, [d.gameStatus]);
  const motionActor = motion.scene?.kind === 'take' ? motion.scene.action?.playerID : undefined;
  const followedPlayer = autoObserve ? motionActor ?? (d.gameStatus === 'drafting' ? d.currentPlayer : data.playerId) : data.playerId;
  const requestedPlayer = manualPlayer ?? followedPlayer;
  const viewedPlayer = data.playerData[requestedPlayer] ? requestedPlayer : data.playerId;
  const [presentedPlayer, setPresentedPlayer] = useState<string | undefined>(viewedPlayer);
  const presentArtwork = useCallback((id?: string) => {
    if (id) motion.refreshGeometry();
    setPresentedPlayer(id);
  }, [motion.refreshGeometry]);
  const switchingPlayer = presentedPlayer !== viewedPlayer;
  const myTurn = enabled && d.gameStatus === 'drafting' && d.currentPlayer === data.playerId && !motionActor && !switchingPlayer;
  const finalReady = useFinalEntrance(d.gameStatus === 'end', motion.enabled, !!motion.scene);
  const ownBoard = viewedPlayer === data.playerId;
  const options = d.legalMoves.filter(move => selection && move.source === selection.source && move.color === selection.color);
  const preview = options.find(move => move.row === row);
  const observedAction = motionActor === viewedPlayer ? motion.scene?.action
    : d.lastAction?.playerID === viewedPlayer ? d.lastAction : undefined;
  const taking = motion.scene?.kind === 'take';
  const board = taking && motionActor === viewedPlayer
    ? motion.scene!.visualBoard ?? motion.scene!.after.playerData[viewedPlayer] : data.playerData[viewedPlayer];
  const supplyBeforeLanding = taking && motion.takePhase !== 'landed';
  const shownFactories = supplyBeforeLanding ? motion.scene!.before.roomData.factories : d.factories;
  const shownSourceSelection = selection ?? (taking && motion.takePhase !== 'preparing' && motion.scene?.action
    ? { source: motion.scene.action.source, color: motion.scene.action.color } : undefined);
  const reviewPhase = (d.gameStatus === 'round_result' || d.gameStatus === 'end') && !taking;
  const reset = () => { setSelection(undefined); setRow(undefined); };
  useEffect(() => {
    setSelection(undefined); setRow(undefined);
  }, [data.seq, session.connection.status]);
  const showPlayer = (id: string) => {
    setManualView({ playerID: id, turnKey }); setPanel(undefined);
    if (motion.scene && motion.scene.action?.playerID !== id) motion.finish(motion.scene.id);
  };
  const inspect = (nextSource: number) => {
    if (!myTurn) return;
    setManualView({ playerID: data.playerId, turnKey }); setSource(nextSource); setPanel('source');
  };
  const pick = (nextSource: number, color: number) => {
    if (!myTurn) return;
    motion.capturePick(nextSource, color);
    setManualView(undefined); setSelection({ source: nextSource, color }); setRow(undefined); setPanel(undefined);
  };
  const selectRow = (target: number) => {
    if (myTurn && ownBoard && options.some(move => move.row === target)) setRow(target);
  };
  const confirm = () => {
    if (!myTurn || !ownBoard || !preview) return;
    motion.captureOrigin();
    session.submit('game_take_tiles', { source: preview.source, color: preview.color, row: preview.row });
  };
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (!myTurn || !ownBoard || panel || event.altKey || event.ctrlKey || event.metaKey
        || (event.target instanceof HTMLElement && event.target.closest('input,textarea,select,[role="dialog"],dialog'))) return;
      if (/^[1-5]$/.test(event.key) && selection) {
        const target = Number(event.key) - 1;
        if (options.some(move => move.row === target)) { event.preventDefault(); setRow(target); }
      }
      if (event.key === 'Escape') { event.preventDefault(); reset(); }
      if (event.key === 'Enter' && preview) {
        event.preventDefault(); motion.captureOrigin();
        session.submit('game_take_tiles', { source: preview.source, color: preview.color, row: preview.row });
      }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [myTurn, ownBoard, panel, selection, options, preview, session, motion.captureOrigin]);

  if (d.gameStatus === 'end' && !review && !pendingEnd && !motion.scene && finalReady) {
    return <Results data={data} enabled={enabled} rematchPending={startNextMatchPending} onExit={onLeave}
      onReview={() => setReview(true)} onRematch={onStartNextMatch} />;
  }
  const humans = d.playerOrder.filter(id => !d.players[id]?.ai);
  let primary: ReactNode;
  if (d.gameStatus === 'round_result') {
    primary = <ActionButton variant="primary" disabled={!enabled || d.players[data.playerId]?.ready === true || !humans.includes(data.playerId)}
      onClick={() => { if (motion.scene) motion.finish(motion.scene.id); session.submit('game_next_round'); }}>
      {d.players[data.playerId]?.ready ? '已确认，等待同桌' : '开始下一轮'}
    </ActionButton>;
  } else if (d.gameStatus === 'end') primary = <ActionButton variant="primary" disabled={!finalReady} onClick={() => setReview(false)}>返回结算</ActionButton>;
  else if (d.gameStatus === 'waiting') primary = <ActionButton disabled>等待同桌进入</ActionButton>;
  else if (!myTurn) primary = <ActionButton disabled>等待下一手</ActionButton>;
  else if (!ownBoard) primary = <ActionButton variant="primary" onClick={() => showPlayer(data.playerId)}>查看我的作品</ActionButton>;
  else if (!selection) primary = <ActionButton variant="primary" disabled>先选择一组花砖</ActionButton>;
  else primary = <ActionButton variant="primary" disabled={!preview} onClick={confirm}><Check size={17} />
    {preview ? row === -1 ? '确认放入地板行' : '确认拿砖 · 第 ' + ((row ?? 0) + 1) + ' 行' : '选择一条花纹行'}
  </ActionButton>;

  const detail = selection && ownBoard
    ? <div className="az-placement-summary">
      <header><Tile color={selection.color} /><span>{colorNames[selection.color]} ×{options[0]?.count ?? 0}
        {preview && <small> · 预计 +{preview.points} · 地板 −{preview.penalty}</small>}</span>
      </header><button type="button" className="az-reselect" onClick={reset}><ArrowLeft size={14} />重选花砖</button>
    </div>
    : <div className="az-current-task">
      {reviewPhase ? <><strong>{d.gameStatus === 'end' ? '作品已完成' : '本轮已上墙'}</strong><span>下一轮由{playerName(d.nextStarter, d.players)}先选。</span></>
        : observedAction && motion.takePhase !== 'preparing' ? <header className="az-observed-action"><Tile color={observedAction.color} /><span>
          {playerName(viewedPlayer, d.players)} · {colorNames[observedAction.color]} ×{observedAction.count}
          <small>{observedAction.row < 0 ? '全部进入地板行' : '第 ' + (observedAction.row + 1) + ' 行 · 放入 ' + observedAction.placed + ' 块'}</small>
        </span></header>
          : <><strong>{myTurn ? ownBoard ? '轮到你了' : '正在查看' + playerName(viewedPlayer, d.players) : playerName(motionActor ?? d.currentPlayer, d.players) + '正在选砖'}</strong>
            <span>{myTurn ? '点击工坊选颜色，再选花纹行。' : '工坊与作品同屏展示。'}</span></>}
    </div>;
  const actions = <section className="az-action-panel az-confirm-only az-stable-actions" aria-label="当前操作预览" data-game-action-panel>{primary}</section>;
  const artwork = board && <ArtworkTransition playerID={viewedPlayer} enabled={motion.enabled} onPresented={presentArtwork} takePhase={motionActor === viewedPlayer ? motion.takePhase : undefined}>
    <PlayerBoard compact board={board} playerID={viewedPlayer} name={ownBoard ? '你' : playerName(viewedPlayer, d.players)}
      selection={ownBoard && !motion.ownLanding ? preview : undefined} observedAction={observedAction}
      moves={reviewPhase ? d.roundResults[viewedPlayer]?.moves : undefined}
      motionMoves={taking && motion.scene?.roundEnding ? [] : undefined}
      takePhase={motionActor === viewedPlayer ? motion.takePhase : undefined}
      floorStart={motionActor === viewedPlayer ? motion.scene?.before.playerData[viewedPlayer]?.floor.length : undefined}
      onRow={myTurn && ownBoard && selection ? selectRow : undefined} legalRows={options.map(move => move.row)} labels={labels} />
  </ArtworkTransition>;
  const table = reviewPhase
    ? <RoundReview key={d.round + ':' + d.gameStatus} data={data} labels={labels}
      initialBoardOpen finalReview={d.gameStatus === 'end'} onInspectPlayer={showPlayer} artwork={artwork}
      artworkName={ownBoard ? '你' : playerName(viewedPlayer, d.players)} />
    : <GameScrollRegion name="azul-table" aria-label="工坊与玩家作品" className="az-table-scroll"><div className="az-table-content">
      {d.gameStatus === 'waiting' ? <AzulLoading title="工匠们正在入场。" description="正在同步这一局的花砖与棋盘" /> : artwork}
      <div className="az-table-activity" aria-label="当前拿砖与落位">{session.feedback ? <Feedback error>{session.feedback}</Feedback> : detail}</div>
      <FactoryOffer factories={shownFactories} center={supplyBeforeLanding ? motion.scene!.before.roomData.center : d.center}
        firstAvailable={supplyBeforeLanding ? motion.scene!.before.roomData.firstAvailable : d.firstAvailable}
        selection={shownSourceSelection} enabled={myTurn} mobile={isMobile} onPick={pick} onInspect={inspect}
        departingSource={supplyBeforeLanding ? motion.scene?.action?.source : undefined} takePhase={motion.takePhase} />
    </div></GameScrollRegion>;
  return <PlayMotionContext.Provider value={{ enabled: motion.enabled, roundKey: data.matchID + ':' + d.round,
    roundScene: motion.roundScene, scoreFrame: motion.scoreFrame, scene: motion.scene, takePhase: motion.takePhase, showBoard: motion.showBoard }}>
    <GameMatchViewport variant="board-with-sidebar" topbar={<GameMatchTopbar onBack={onLeave} backLabel="离开牌桌"
      kicker={'第 ' + d.round + ' 轮'} title={data.roomID} status={myTurn ? '轮到你' : undefined}
      deadline={d.gameStatus === 'drafting' && !motionActor && !switchingPlayer ? d.turnDeadline : d.gameStatus === 'round_result' ? d.transitionDeadline : undefined}
      actions={[{ id: 'rules', label: '玩法说明', onAction: () => setPanel('help') },
        { id: 'activity', label: '牌桌动态', onAction: () => setPanel('history') },
        { id: 'settings', label: '显示设置', onAction: () => setPanel('settings') }]} />}>
      <div ref={motionRootRef} className={'az-play az-compact-play ' + (motion.enabled ? 'az-motion-enabled' : 'az-reduced')}
        style={{ '--az-motion-rate': PLAYBACK_RATE } as CSSProperties} data-player-count={d.playerOrder.length} data-game-play-content>
        <PlayerStrip data={data} activePlayer={motionActor} compact={isMobile && viewport.height <= 640} reduced={!motion.enabled} onOpen={showPlayer} />
        <GameBoardActionLayout variant="sidebar" actionBudget={actionBudget} label="花砖牌桌" className="az-table-layout" board={table} actions={actions} />
        {panel === 'help' && <PlayHelp onClose={() => setPanel(undefined)} />}{panel && panel !== 'help' && <Dialog title={panel === 'source' ? sourceName(source) : panel === 'sources' ? '选择花砖' : panel === 'history' ? '牌桌动态' : panel === 'settings' ? '显示设置' : '拿整组，放一行'}
          placement={panel === 'source' || panel === 'sources' ? 'bottom' : 'adaptive'} onClose={() => setPanel(undefined)}>
          {panel === 'source' && <FactoryPicker source={source} tiles={source < 0 ? d.center : d.factories[source] ?? []} onPick={pick} />}
          {panel === 'sources' && <div className="az-source-picker"><FactoryOffer factories={d.factories} center={d.center} firstAvailable={d.firstAvailable}
            enabled={myTurn} mobile onPick={pick} onInspect={inspect} /></div>}
          {panel === 'history' && <div className="az-log">{d.activityLog.map(log => <p key={log.id}>第 {log.round} 轮 · {playerName(log.playerID, d.players)} · {sourceName(log.source)} / {colorNames[log.color]} ×{log.count} → {log.row < 0 ? '地板' : '第 ' + (log.row + 1) + ' 行'}{log.automatic && ' · 自动操作'}</p>)}</div>}
          {panel === 'settings' && <div className="az-settings">
            <ObservePreference enabled={autoObserve} onChange={value => {
              setAutoObserve(value); setManualView(undefined);
              localStorage.setItem(observePreferenceKey, value ? '1' : '0');
            }} />
            <label><input type="checkbox" checked={labels} onChange={event => { setLabels(event.target.checked); localStorage.setItem('azul-labels', event.target.checked ? '1' : '0'); }} />显示花砖色名</label>
            <label><input type="checkbox" checked={reduced} onChange={event => { setReduced(event.target.checked); localStorage.setItem('azul-reduced', event.target.checked ? '1' : '0'); }} />减少动效</label>
          </div>}

        </Dialog>}
        <PlayEffects scene={motion.scene} rootRef={motionRootRef} enabled={motion.enabled} waitingForArtwork={switchingPlayer}
          onDone={motion.finish} onScore={motion.setVisualScore} onTakeStage={motion.setTakeStage} />
      </div>
    </GameMatchViewport>
  </PlayMotionContext.Provider>;
}
