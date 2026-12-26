import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameSnapshot } from '../../model/session';
import type { ParticleApi, Point } from './Particles';
import { confirmedScore, type ScoreEvent } from './events';

export function useGameplayEffects(data: GameSnapshot, reduced: boolean) {
  const root = useRef<HTMLDivElement>(null), particles = useRef<ParticleApi>(null);
  const previous = useRef(data);
  const [moment, setMoment] = useState<ScoreEvent>();
  const timeout = useRef<ReturnType<typeof setTimeout>>();
  const anchor = useCallback((selector: string, fx = .5, fy = .5): Point | undefined => {
    const owner = root.current, node = Array.from(owner?.querySelectorAll(selector) ?? []).find(element => {
      const box = element.getBoundingClientRect();
      return box.width > 0 && box.height > 0;
    });
    if (!owner || !node) return;
    const area = owner.getBoundingClientRect(), box = node.getBoundingClientRect();
    const point = { x: box.left - area.left + box.width * fx, y: box.top - area.top + box.height * fy };
    return point.x >= 0 && point.x <= area.width && point.y >= 0 && point.y <= area.height ? point : undefined;
  }, []);
  const burstDie = useCallback((index: number, kind: 'lock' | 'land') => {
    const point = anchor(`[data-die-index="${index}"]`); if (point) particles.current?.burst(point, kind);
  }, [anchor]);
  const select = useCallback((category: string) => {
    const point = anchor(`[data-yz-category="${category}"]`, .84, .5); if (point) particles.current?.burst(point, 'select');
  }, [anchor]);
  useEffect(() => {
    const before = previous.current;
    previous.current = data;
    if (before.roomID !== data.roomID || before.matchID !== data.matchID) {
      clearTimeout(timeout.current); setMoment(undefined); particles.current?.clear(); return;
    }
    if (document.hidden) return;
    data.roomData.held.forEach((held, index) => {
      if (held && !before.roomData.held[index] && before.roomData.turnNumber === data.roomData.turnNumber) burstDie(index, 'lock');
    });
    const event = confirmedScore(before, data);
    if (!event || data.roomData.gameStatus === 'end') return;
    setMoment(event);
    const from = anchor(`[data-yz-category="${event.category}"]`, .75),
      to = anchor(`[data-yz-player="${event.playerID}"] .yz-player-score`, .4);
    if (from && to) particles.current?.score(from, to, event.amount, event.tier === 'great' || event.tier === 'yahtzee');
    if (event.tier === 'great' || event.tier === 'yahtzee') {
      const point = anchor('.yz-dice-pane'); if (point) particles.current?.burst(point, event.tier);
    }
    clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setMoment(undefined), reduced ? 900 : event.tier === 'yahtzee' ? 2200 : event.tier === 'great' ? 1700 : 1300);
  }, [anchor, burstDie, data, reduced]);
  useEffect(() => {
    const hide = () => { if (document.hidden) { clearTimeout(timeout.current); setMoment(undefined); particles.current?.clear(); } };
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); clearTimeout(timeout.current); };
  }, []);
  return { root, particles, moment, select, onLand: (index: number) => burstDie(index, 'land') };
}
