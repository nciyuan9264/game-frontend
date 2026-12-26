import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { AzulWallMove } from '@/api/generated/game-platform';
import type { GameSnapshot } from '../../model/session';
import { captureGeometry, visiblePoint, boardSelector, type Point, type Scene } from './model';

interface ScoreFrame { sceneID: number; playerID: string; value: number }
export const PlayMotionContext = createContext<{ enabled: boolean; roundKey: string; roundScene?: Scene; scoreFrame?: ScoreFrame; showBoard?: (playerID: string) => void } | undefined>(undefined);
export function usePlayMotion(data: GameSnapshot, connected: boolean, reduced: boolean, rootRef: RefObject<HTMLDivElement>) {
  const [systemReduced, setSystemReduced] = useState(() => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [scene, setScene] = useState<Scene>();
  const [roundScene, setRoundScene] = useState<Scene>();
  const [scoreFrame, setScoreFrame] = useState<ScoreFrame>();
  const previous = useRef<GameSnapshot>();
  const geometry = useRef(new Map<string, Point>()), origin = useRef<Point>();
  const nextID = useRef(0), playedBoards = useRef(new Set<string>());
  const enabled = connected && !reduced && !systemReduced;
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setSystemReduced(media.matches); media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  useLayoutEffect(() => {
    const before = previous.current, root = rootRef.current; previous.current = data;
    if (!enabled || !root || !before || before.matchID !== data.matchID || document.hidden) { setScene(undefined); setRoundScene(undefined); setScoreFrame(undefined); geometry.current.clear(); origin.current = undefined; playedBoards.current.clear(); }
    else if (data.roomData.round !== before.roomData.round) { setScene(undefined); setRoundScene(undefined); setScoreFrame(undefined); playedBoards.current.clear(); origin.current = undefined; }
    else if (data.roomData.gameStatus === 'round_result' && before.roomData.gameStatus === 'drafting') {
      const round: Scene = { id: ++nextID.current, kind: 'round', before, after: data, geometry: new Map(geometry.current) };
      setRoundScene(round); setScene(round);
      setScoreFrame(undefined);
    } else {
      const action = data.roomData.lastAction, old = before.roomData.lastAction;
      const fresh = action && action.round === data.roomData.round && action.id !== old?.id && action.id === (old?.id ?? 0) + 1;
      if (fresh && data.roomData.gameStatus === 'drafting') {
        setScene({ id: ++nextID.current, kind: 'take', before, after: data, action, origin: origin.current, geometry: new Map(geometry.current) });
        origin.current = undefined;
      }
    }
    if (root) geometry.current = captureGeometry(root, geometry.current);
  });
  const captureOrigin = useCallback(() => {
    const root = rootRef.current; if (!root) return;
    origin.current = visiblePoint(root, '.az-placement-summary > header > .az-tile');
    geometry.current = captureGeometry(root, geometry.current);
  }, [rootRef]);
  const finish = useCallback((id: number) => {
    setScene(current => current?.id === id ? undefined : current);
    setScoreFrame(current => current?.sceneID === id ? undefined : current);
  }, []);
  const setVisualScore = useCallback((id: number, value: number) => setScoreFrame(current => current?.sceneID === id && current.value !== value ? { ...current, value } : current), []);
  const showBoard = useCallback((playerID: string) => {
    if (!enabled || !roundScene || data.roomData.gameStatus !== 'round_result') return;
    const key = `${data.matchID}:${data.roomData.round}:${playerID}`;
    if (playedBoards.current.has(key)) return;
    playedBoards.current.add(key);
    const id = ++nextID.current;
    setScene({ ...roundScene, id, kind: 'wall', boardPlayer: playerID });
    const result = roundScene.after.roomData.roundResults[playerID];
    if (result) setScoreFrame({ sceneID: id, playerID, value: result.before });
  }, [enabled, roundScene, data.matchID, data.roomData.round, data.roomData.gameStatus]);
  return { enabled, scene, roundScene, scoreFrame, setVisualScore, captureOrigin, finish, showBoard, ownLanding: enabled && scene?.kind === 'take' && scene.action?.playerID === data.playerId };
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
    const tick = (now: number) => { start ??= now; const q = Math.max(0, Math.min(1, (now - start) / 280)), next = Math.round(old + (value - old) * (1 - (1 - q) ** 3)); last.current.value = next; setShown(next); if (q < 1) raf = requestAnimationFrame(tick); };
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
