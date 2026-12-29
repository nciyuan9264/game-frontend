import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameSnapshot } from '../../model/session';
import { confirmedClimb, type ClimbEvent } from './events';
import type { ClimbMotionApi } from './MotionCanvas';

export function useClimbEffects(data: GameSnapshot, reduced: boolean) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<ClimbMotionApi>(null);
  const previous = useRef(data), currentKey = useRef('');
  const [event, setEvent] = useState<ClimbEvent>(), [flying, setFlying] = useState(false), [ready, setReady] = useState(false);
  const clear = useCallback(() => { currentKey.current = ''; setEvent(undefined); setFlying(false); canvas.current?.clear(); }, []);
  const impact = useCallback((key: string) => { if (currentKey.current === key) setFlying(false); }, []);
  const done = useCallback((key: string) => { if (currentKey.current === key) { currentKey.current = ''; setEvent(undefined); setFlying(false); } }, []);
  useEffect(() => {
    const before = previous.current; previous.current = data;
    if (before.matchID !== data.matchID || before.roomID !== data.roomID
      || before.roomData.turnNumber !== data.roomData.turnNumber || data.roomData.gameStatus === 'end') { clear(); return; }
    if (document.hidden) return;
    const next = confirmedClimb(before, data); if (!next) return;
    currentKey.current = next.key; setEvent(next); setFlying(next.kind === 'advance' && !reduced && ready);
  }, [clear, data, ready, reduced]);
  useEffect(() => {
    const hide = () => { if (document.hidden) clear(); };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, [clear]);
  useEffect(() => { if (reduced) setFlying(false); }, [reduced]);
  const land = useCallback((index: number) => canvas.current?.land(index), []);
  return { root, canvas, event, flying, ready: setReady, impact, done, land };
}
