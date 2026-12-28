import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { confirmedPlayEffect, type CatanPlayEffect } from '../model/play-effects';
import type { GameSnapshot } from '../model/session';

export function useCatanMotionPreference() {
  const [reduced, setReduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media?.matches ?? false);
    media?.addEventListener('change', update);
    return () => media?.removeEventListener('change', update);
  }, []);
  return reduced;
}

export function useCatanPlayEffects(data: GameSnapshot, connected: boolean, epoch: number) {
  const reduced = useCatanMotionPreference();
  const previous = useRef<{ data: GameSnapshot; connected: boolean; epoch: number }>();
  const [effect, setEffect] = useState<CatanPlayEffect>();
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = { data, connected, epoch };
    if (!before || !connected || !before.connected || before.epoch !== epoch || before.data.matchID !== data.matchID || reduced || document.hidden) {
      setEffect(undefined);
      return;
    }
    const next = confirmedPlayEffect(before.data, data);
    if (next) setEffect(next);
    else if (data.roomData.activityLog.filter(action => action.id > (before.data.roomData.activityLog.at(-1)?.id ?? 0)).length > 1) setEffect(undefined);
  }, [data, connected, epoch, reduced]);
  useEffect(() => {
    if (!effect) return;
    const timer = setTimeout(() => setEffect(undefined), 1100);
    return () => clearTimeout(timer);
  }, [effect]);
  useEffect(() => {
    const hide = () => { if (document.hidden) { previous.current = undefined; setEffect(undefined); } };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);
  return { effect, reduced };
}
