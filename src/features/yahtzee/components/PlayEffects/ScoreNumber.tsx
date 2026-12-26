import { useEffect, useState } from 'react';
import type { ScoreEvent } from './events';
export function ScoreNumber({ value, event, reduced }: { value: number; event?: ScoreEvent; reduced: boolean }) {
  const [display, setDisplay] = useState(value);
  useEffect(() => {
    if (reduced || document.hidden || !event || !event.amount || event.to !== value) { setDisplay(value); return; }
    const from = event.from, start = performance.now() + 260;
    let frame = 0;
    const tick = (time: number) => {
      const progress = Math.max(0, Math.min(1, (time - start) / 620));
      const next = Math.round(from + (value - from) * (1 - (1 - progress) ** 3)); setDisplay(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    const hide = () => { if (document.hidden) { cancelAnimationFrame(frame); setDisplay(value); } };
    document.addEventListener('visibilitychange', hide);
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', hide); };
  }, [event, reduced, value]);
  return <span aria-hidden="true" className={event ? 'yz-score-number-pulse' : undefined}>{display}</span>;
}
