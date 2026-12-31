import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import type { GameSnapshot } from '../model/session';
import { completeCue, cueDuration, initialPresentation, raceFrame, reconcilePresentation } from './presentation';

export function useRacePresentation(data: GameSnapshot, connected: boolean, epoch: number) {
  const reduced = !!useReducedMotion();
  const [hidden, setHidden] = useState(() => document.hidden), [fast, setFast] = useState(false);
  const frame = raceFrame(data, connected, epoch), disabled = reduced || hidden;
  const [state, setState] = useState(() => initialPresentation(frame, disabled));
  const next = reconcilePresentation(state, frame, disabled);
  if (next !== state) setState(next);
  const current = next.current;
  const timing = useRef({ id: '', started: 0 });
  if (timing.current.id !== current?.id) timing.current = { id: current?.id ?? '', started: performance.now() };
  const duration = cueDuration(current, fast, next.queue.length);
  const complete = useCallback((id: string) => setState(s => completeCue(s, id)), []);
  const skip = useCallback(() => setState(s => initialPresentation(s.frame, s.disabled)), []);
  useEffect(() => {
    const visibility = () => { setHidden(document.hidden); if (document.hidden) skip(); };
    document.addEventListener('visibilitychange', visibility);
    return () => document.removeEventListener('visibilitychange', visibility);
  }, [skip]);
  useEffect(() => {
    if (!current) return;
    const timer = window.setTimeout(() => complete(current.id), Math.max(0, duration - (performance.now() - timing.current.started)));
    return () => clearTimeout(timer);
  }, [current?.id, current, duration, complete]);
  return { racers: next.racers, cue: current, duration, fast, setFast, skip, reduced: disabled, queued: next.queue.length };
}
