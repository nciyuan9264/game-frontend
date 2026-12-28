import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { CarcassonneClaim } from '@/api/generated/game-platform';
import { BOARD_MOTION, boardClaimKey, boardFocusCamera, boardTileKey, collectBoardMotions, smoothBoardMotion,
  type BoardCamera, type BoardMotionEvent, type BoardMotionSnapshot, type BoardObservation } from '../model/board-motion';
import type { Tile } from '../model/types';

const query = '(prefers-reduced-motion: reduce)';
const subscribe = (callback: () => void) => { if (!window.matchMedia) return () => {}; const media = window.matchMedia(query); media.addEventListener('change', callback); return () => media.removeEventListener('change', callback); };
const reducedSnapshot = () => window.matchMedia?.(query).matches === true;
interface ActiveMotion { event: BoardMotionEvent; start: number; lead: number; duration: number; from: BoardCamera; to: BoardCamera }
interface MotionFrame { active?: BoardMotionEvent; elapsed: number; lead: number; queued: BoardMotionEvent[]; receipt?: BoardMotionEvent }
const emptyFrame = (): MotionFrame => ({ elapsed: 0, lead: 0, queued: [] });

export function useBoardMotion(input: { tiles: Tile[]; claims: CarcassonneClaim[]; observation?: BoardObservation;
  size: { width: number; height: number }; fit: BoardCamera; minimumScale: number; previewKey?: string }) {
  const reduced = useSyncExternalStore(subscribe, reducedSnapshot, () => false);
  const latest = useRef(input); latest.current = input;
  const cameraRef = useRef<BoardCamera>(); const [camera, setCamera] = useState<BoardCamera>();
  const [frame, setFrame] = useState<MotionFrame>(emptyFrame);
  const previous = useRef<BoardMotionSnapshot>();
  const queue = useRef<BoardMotionEvent[]>([]), active = useRef<ActiveMotion>();
  const receipt = useRef<{ event: BoardMotionEvent; until: number }>();
  const tween = useRef<{ start: number; duration: number; from: BoardCamera; to: BoardCamera }>();
  const raf = useRef(0), manualUntil = useRef(0), isReduced = useRef(reduced); isReduced.current = reduced;
  const gestures = useRef(0), receiptTimer = useRef<ReturnType<typeof setTimeout>>();
  const tickRef = useRef<(now: number) => void>(() => {});
  const writeCamera = useCallback((value: BoardCamera) => { cameraRef.current = value; setCamera(value); }, []);
  const schedule = useCallback(() => { if (!raf.current) raf.current = requestAnimationFrame(now => tickRef.current(now)); }, []);
  const publish = useCallback((now: number) => setFrame({ active: active.current?.event, elapsed: active.current ? now - active.current.start : 0,
    lead: active.current?.lead ?? 0, queued: [...queue.current], receipt: receipt.current?.event }), []);
  const settle = useCallback((remember = true, newest?: BoardMotionEvent) => {
    const event = newest ?? queue.current.at(-1) ?? active.current?.event ?? receipt.current?.event;
    active.current = undefined; queue.current = []; tween.current = undefined;
    if (remember && event) receipt.current = { event, until: performance.now() + BOARD_MOTION.receipt };
    else if (!remember) receipt.current = undefined;
    cancelAnimationFrame(raf.current); raf.current = 0; publish(performance.now());
    clearTimeout(receiptTimer.current); receiptTimer.current = undefined;
    if (receipt.current) schedule();
  }, [publish, schedule]);
  const startNext = useCallback((now: number) => {
    const event = queue.current.shift(); if (!event) return;
    const data = latest.current, from = cameraRef.current ?? data.fit;
    const focus = event.owner !== data.observation?.selfID && !gestures.current && now >= manualUntil.current && !isReduced.current
      ? boardFocusCamera(from, event.tile, data.size) : { camera: from, duration: 0 };
    if (focus.duration) tween.current = undefined;
    active.current = { event, start: now, lead: focus.duration, duration: focus.duration + BOARD_MOTION[event.kind] + BOARD_MOTION.hold, from, to: focus.camera };
    clearTimeout(receiptTimer.current); receiptTimer.current = undefined;
    receipt.current = undefined; publish(now); schedule();
  }, [publish, schedule]);
  tickRef.current = now => {
    raf.current = 0;
    const current = active.current;
    if (current) {
      const elapsed = now - current.start;
      if (current.lead) {
        const t = smoothBoardMotion(elapsed / current.lead);
        writeCamera({ x: current.from.x + (current.to.x - current.from.x) * t, y: current.from.y + (current.to.y - current.from.y) * t, scale: current.from.scale });
      }
      if (elapsed >= current.duration) {
        receipt.current = { event: current.event, until: now + BOARD_MOTION.receipt }; active.current = undefined; startNext(now);
      }
    }
    const move = tween.current;
    if (move) {
      const t = smoothBoardMotion((now - move.start) / move.duration);
      writeCamera({ x: move.from.x + (move.to.x - move.from.x) * t, y: move.from.y + (move.to.y - move.from.y) * t, scale: move.from.scale + (move.to.scale - move.from.scale) * t });
      if (t >= 1) tween.current = undefined;
    }
    if (receipt.current && now >= receipt.current.until) receipt.current = undefined;
    publish(now); clearTimeout(receiptTimer.current); receiptTimer.current = undefined;
    if (active.current || tween.current) schedule();
    else if (receipt.current) receiptTimer.current = setTimeout(schedule, Math.max(1, receipt.current.until - now));
  };
  useLayoutEffect(() => { if (input.size.width && input.size.height && !cameraRef.current) writeCamera(input.fit); }, [input.size.width, input.size.height, input.fit, writeCamera]);
  useLayoutEffect(() => {
    const observation = input.observation;
    if (!observation) { previous.current = undefined; settle(false); return; }
    const next = { observation, tiles: input.tiles, claims: input.claims }, before = previous.current;
    if (!before || !observation.live || !before.observation.live || before.observation.matchID !== observation.matchID || before.observation.selfID !== observation.selfID) { previous.current = next; settle(false); return; }
    if (observation.seq <= before.observation.seq) return;
    previous.current = next;
    const confirmed = collectBoardMotions(before, next);
    if (confirmed.some(event => event.owner === observation.selfID)) settle(false);
    const events = confirmed.filter(event => event.owner !== observation.selfID);
    if (document.hidden || input.tiles.length < before.tiles.length) { settle(false); return; }
    if (reduced) { settle(true, events.at(-1)); return; }
    if (queue.current.length + events.length > BOARD_MOTION.maxQueue) { settle(false); queue.current = events.slice(-2); }
    else queue.current.push(...events);
    if (!active.current) startNext(performance.now()); else publish(performance.now());
  }, [input.observation, input.tiles, input.claims, publish, reduced, settle, startNext]);
  useEffect(() => { if (reduced) settle(); }, [reduced, settle]);
  useEffect(() => {
    const hidden = () => { if (document.hidden) settle(false); };
    const resize = () => settle(false);
    document.addEventListener('visibilitychange', hidden); window.addEventListener('resize', resize);
    return () => { document.removeEventListener('visibilitychange', hidden); window.removeEventListener('resize', resize); cancelAnimationFrame(raf.current); clearTimeout(receiptTimer.current); raf.current = 0; active.current = undefined; queue.current = []; receipt.current = undefined; tween.current = undefined; gestures.current = 0; };
  }, [settle]);
  const manual = useCallback(() => { manualUntil.current = performance.now() + BOARD_MOTION.manualPause; settle(); }, [settle]);
  const beginGesture = useCallback(() => { gestures.current++; manual(); }, [manual]);
  const endGesture = useCallback(() => { gestures.current = Math.max(0, gestures.current - 1); manualUntil.current = performance.now() + BOARD_MOTION.manualPause; }, []);
  useLayoutEffect(() => { if (input.previewKey) manual(); }, [input.previewKey, manual]);
  const zoom = useCallback((factor: number) => { manual(); const data = latest.current, value = cameraRef.current ?? data.fit;
    writeCamera({ ...value, scale: Math.max(Math.max(.1, data.minimumScale), Math.min(7, value.scale * factor)) }); }, [manual, writeCamera]);
  const pan = useCallback((dx: number, dy: number) => { manual(); const value = cameraRef.current ?? latest.current.fit;
    writeCamera({ ...value, x: value.x - dx / value.scale, y: value.y - dy / value.scale }); }, [manual, writeCamera]);
  const fitToMap = useCallback(() => { manual(); manualUntil.current = 0; const data = latest.current, from = cameraRef.current ?? data.fit;
    if (isReduced.current) writeCamera(data.fit);
    else { tween.current = { start: performance.now(), duration: 320, from, to: data.fit }; schedule(); }
  }, [manual, schedule, writeCamera]);
  const appearance = (kind: 'tile' | 'meeple', key: string) => {
    const matches = (event: BoardMotionEvent) => event.kind === kind && (kind === 'tile' ? boardTileKey(event.tile) : boardClaimKey(event.tile, event.feature!.id, event.owner)) === key;
    if (frame.queued.some(matches)) return { opacity: 0, offset: 0, scale: 1 };
    if (frame.active && matches(frame.active)) {
      const t = smoothBoardMotion((frame.elapsed - frame.lead) / BOARD_MOTION[kind]);
      return { opacity: t, offset: -(kind === 'tile' ? 10 : 7) * (1 - t), scale: (kind === 'tile' ? .96 : .78) + (kind === 'tile' ? .04 : .22) * t };
    }
    return { opacity: 1, offset: 0, scale: 1 };
  };
  return { view: camera ?? input.fit, frame, appearance, zoom, pan, fitToMap, manual, beginGesture, endGesture, reduced,
    phase: frame.active ? frame.elapsed < frame.lead ? 'camera' : frame.elapsed < frame.lead + BOARD_MOTION[frame.active.kind] ? 'arrival' : 'hold' : 'idle' };
}
