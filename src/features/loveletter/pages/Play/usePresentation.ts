import { useEffect, useRef, useState } from 'react';
import type { GameSnapshot } from '../../model/session';
import { letterMotions, type LetterMotion } from './presentation';

export function usePresentation(data: GameSnapshot, connected: boolean, epoch: number) {
  const previous = useRef({ data, connected, epoch });
  const [motions, setMotions] = useState<LetterMotion[]>([]);
  useEffect(() => {
    const old = previous.current;
    previous.current = { data, connected, epoch };
    const fresh = connected && old.connected && epoch === old.epoch
      ? letterMotions(old.data, data) : [];
    if (!fresh.length) return;
    setMotions(fresh);
  }, [data, connected, epoch]);
  useEffect(() => {
    if (!motions.length) return;
    const timer = window.setTimeout(() => setMotions([]), 1600);
    return () => window.clearTimeout(timer);
  }, [motions]);
  useEffect(() => {
    if (!connected) setMotions([]);
    const hide = () => { if (document.hidden) setMotions([]); };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, [connected]);
  return motions;
}
