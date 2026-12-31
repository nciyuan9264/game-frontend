import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { AzulWallMove } from '@/api/generated/game-platform';
import type { GameSnapshot } from '../../model/session';
import { PLAYBACK_RATE, WALL_PLAYBACK_RATE, AI_SELECT_WAIT, AI_PICK_HOLD, TURN_LANDING_HOLD, beforeWallBoard, captureGeometry, visiblePoint, boardSelector, type Point, type Scene } from './model';

interface ScoreFrame { sceneID: number; playerID: string; value: number }
export type TakePhase = 'preparing' | 'selected' | 'placing' | 'landed';
const humanTiming = { landingHold: TURN_LANDING_HOLD * PLAYBACK_RATE };
const aiTiming = { ...humanTiming, selectDelay: AI_SELECT_WAIT * PLAYBACK_RATE, pickDelay: (AI_SELECT_WAIT + AI_PICK_HOLD) * PLAYBACK_RATE };
export const PlayMotionContext = createContext<{ enabled: boolean; roundKey: string; roundScene?: Scene; scoreFrame?: ScoreFrame; scene?: Scene; takePhase?: TakePhase; showBoard?: (playerID: string) => void } | undefined>(undefined);
export function usePlayMotion(data: GameSnapshot, connected: boolean, reduced: boolean, rootRef: RefObject<HTMLDivElement>, observing = true) {
  const [systemReduced, setSystemReduced] = useState(() => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [scene, setScene] = useState<Scene>();
  const [roundScene, setRoundScene] = useState<Scene>();
  const [scoreFrame, setScoreFrame] = useState<ScoreFrame>();
  const [takePhase, setTakePhase] = useState<TakePhase>();
  const previous = useRef<GameSnapshot>();
  const geometry = useRef(new Map<string, Point>()), origin = useRef<Point>();
  const nextID = useRef(0), playedBoards = useRef(new Set<string>());
  const pendingRound = useRef<Scene>();
  const activeScene = useRef<Scene>();
  const queuedTakes = useRef<Scene[]>([]);
  const geometryFrame = useRef(0);
  const enabled = connected && !reduced && !systemReduced;
  const refreshGeometry = useCallback(() => {
    if (geometryFrame.current) return;
    geometryFrame.current = requestAnimationFrame(() => {
      geometryFrame.current = 0;
      const root = rootRef.current;
      if (root && !document.hidden) geometry.current = captureGeometry(root, geometry.current);
    });
  }, [rootRef]);
  const beginScene = useCallback((next: Scene) => {
    activeScene.current = next;
    setScene(next);
    setTakePhase(next.kind === 'take' ? next.selectDelay ? 'preparing' : next.pickDelay ? 'selected' : 'placing' : undefined);
  }, []);
  const playTake = useCallback((next: Scene) => {
    if (activeScene.current?.kind === 'take') queuedTakes.current.push(next);
    else beginScene(next);
  }, [beginScene]);
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled) return;
    refreshGeometry();
    const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(refreshGeometry);
    resize?.observe(root);
    const scroll = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('.az-player-rail')) return;
      refreshGeometry();
    };
    root.addEventListener('scroll', scroll, true); window.addEventListener('resize', refreshGeometry);
    let active = true;
    void document.fonts?.ready.then(() => { if (active) refreshGeometry(); });
    return () => {
      active = false; resize?.disconnect(); cancelAnimationFrame(geometryFrame.current); geometryFrame.current = 0;
      root.removeEventListener('scroll', scroll, true); window.removeEventListener('resize', refreshGeometry);
    };
  }, [enabled, rootRef, refreshGeometry]);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setSystemReduced(media.matches); media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  useLayoutEffect(() => {
    const before = previous.current, root = rootRef.current; previous.current = data;
    if (!enabled || !root || !before || before.matchID !== data.matchID || document.hidden) { setScene(undefined); activeScene.current = undefined; queuedTakes.current = []; setRoundScene(undefined); setScoreFrame(undefined); setTakePhase(undefined); pendingRound.current = undefined; geometry.current.clear(); origin.current = undefined; playedBoards.current.clear(); }
    else if (data.roomData.round !== before.roomData.round) { setScene(undefined); activeScene.current = undefined; queuedTakes.current = []; setRoundScene(undefined); setScoreFrame(undefined); setTakePhase(undefined); pendingRound.current = undefined; playedBoards.current.clear(); origin.current = undefined; }
    else if (['round_result', 'end'].includes(data.roomData.gameStatus) && before.roomData.gameStatus === 'drafting') {
      const round: Scene = { id: ++nextID.current, kind: 'round', before, after: data, geometry: new Map(geometry.current) };
      const action = data.roomData.lastAction, board = action && before.playerData[action.playerID];
      const ai = action && data.roomData.players[action.playerID]?.ai;
      if (action && board && (observing || action.playerID === data.playerId) && action.id === (before.roomData.lastAction?.id ?? 0) + 1) {
        pendingRound.current = round;
        setRoundScene(undefined);
        playTake({ id: ++nextID.current, kind: 'take', before, after: data, action, geometry: new Map(geometry.current), ...(ai ? aiTiming : humanTiming), roundEnding: true, visualBoard: beforeWallBoard(board, action) });
      } else if (activeScene.current?.kind === 'take') pendingRound.current = round;
      else { setRoundScene(round); beginScene(round); }
      setScoreFrame(undefined);
    } else {
      const action = data.roomData.lastAction, old = before.roomData.lastAction;
      const fresh = action && action.round === data.roomData.round && action.id !== old?.id && action.id === (old?.id ?? 0) + 1;
      if (fresh && data.roomData.gameStatus === 'drafting') {
        const ai = data.roomData.players[action.playerID]?.ai;
        playTake({ id: ++nextID.current, kind: 'take', before, after: data, action, origin: origin.current, geometry: new Map(geometry.current), ...(ai ? aiTiming : humanTiming) });
        origin.current = undefined;
      }
    }
    if (root && enabled) refreshGeometry();
  }, [data, enabled, observing, rootRef, beginScene, playTake, refreshGeometry]);
  const captureOrigin = useCallback(() => {
    const root = rootRef.current; if (!root) return;
    origin.current = visiblePoint(root, '.az-placement-summary > header > .az-tile') ?? origin.current;
  }, [rootRef]);
  const capturePick = useCallback((source: number, color: number) => {
    const root = rootRef.current; if (!root) return;
    origin.current = visiblePoint(root, `dialog[open] .az-tile-${color}`) ?? visiblePoint(root, source < 0 ? `.az-center-groups [data-azul-color="${color}"] .az-tile` : `[data-azul-factory="${source}"] .az-tile-${color}`);
  }, [rootRef]);
  const finish = useCallback((id: number) => {
    if (id !== activeScene.current?.id) return;
    const next = queuedTakes.current.shift();
    if (next) beginScene(next);
    else if (pendingRound.current) {
      const round = pendingRound.current; pendingRound.current = undefined;
      setRoundScene(round); beginScene(round);
    } else { activeScene.current = undefined; setScene(undefined); setTakePhase(undefined); }
    setScoreFrame(current => current?.sceneID === id ? undefined : current);
  }, [beginScene]);
  const setTakeStage = useCallback((id: number, phase: TakePhase) => { if (id === activeScene.current?.id) setTakePhase(current => current === phase ? current : phase); }, []);
  const setVisualScore = useCallback((id: number, value: number) => setScoreFrame(current => current?.sceneID === id && current.value !== value ? { ...current, value } : current), []);
  const showBoard = useCallback((playerID: string) => {
    if (!enabled || !roundScene || !['round_result', 'end'].includes(data.roomData.gameStatus)) return;
    const key = `${data.matchID}:${data.roomData.round}:${playerID}`;
    if (playedBoards.current.has(key)) return;
    playedBoards.current.add(key);
    const id = ++nextID.current;
    beginScene({ ...roundScene, id, kind: 'wall', boardPlayer: playerID });
    const result = roundScene.after.roomData.roundResults[playerID];
    if (result) setScoreFrame({ sceneID: id, playerID, value: result.before });
  }, [enabled, roundScene, data.matchID, data.roomData.round, data.roomData.gameStatus, beginScene]);
  return { enabled, scene, roundScene, scoreFrame, takePhase, setTakeStage, setVisualScore, captureOrigin, capturePick, finish, showBoard, refreshGeometry, ownLanding: enabled && scene?.kind === 'take' && scene.action?.playerID === data.playerId };
}

export function MotionNumber({ value, identity = '', signed = false, from }: { value: number; identity?: string; signed?: boolean; from?: number }) {
  const motion = useContext(PlayMotionContext);
  const frame = !signed && motion?.scoreFrame?.playerID === identity ? motion.scoreFrame : undefined;
  return motion?.enabled ? <AnimatedNumber value={frame?.value ?? value} identity={`${motion.roundKey}:${identity}:${frame?.sceneID ?? ''}`} signed={signed} from={motion.roundScene ? from : undefined} /> : <>{signed && value > 0 ? '+' : ''}{value}</>;
}
function AnimatedNumber({ value, identity, signed, from }: { value: number; identity: string; signed: boolean; from?: number }) {
  const [shown, setShown] = useState(from ?? value), last = useRef({ identity, value: from ?? value });
  useLayoutEffect(() => {
    if (last.current.identity !== identity) { last.current = { identity, value }; setShown(value); return; }
    const old = last.current.value; let start: number | undefined, raf = 0;
    if (old === value) { setShown(value); return; }
    const tick = (now: number) => { start ??= now; const q = Math.max(0, Math.min(1, (now - start) / (650 / WALL_PLAYBACK_RATE))), next = Math.round(old + (value - old) * (1 - (1 - q) ** 3)); last.current.value = next; setShown(next); if (q < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [value, identity]);
  return <>{signed && shown > 0 ? '+' : ''}{shown}</>;
}

export function useWallEntrance(ref: RefObject<HTMLElement>, playerID: string | undefined, moves: readonly AzulWallMove[]) {
  const motion = useContext(PlayMotionContext);
  useEffect(() => {
    const node = ref.current;
    if (!node || !playerID || !moves.length || !motion?.enabled || !motion.roundScene || !motion.showBoard) return;
    const show = () => { if (visiblePoint(node.closest<HTMLElement>('.az-play') ?? node, boardSelector(playerID))) motion.showBoard?.(playerID); };
    if (typeof IntersectionObserver === 'undefined') { show(); return; }
    const observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) show(); }, { threshold: .2 });
    observer.observe(node); show(); return () => observer.disconnect();
  }, [ref, playerID, moves, motion?.enabled, motion?.roundScene, motion?.showBoard]);
}
