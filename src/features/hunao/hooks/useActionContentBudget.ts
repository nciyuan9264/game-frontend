import { useLayoutEffect, useState, type RefObject } from 'react';
import { useMobileViewport } from '@/features/game-core/hooks/useMobileViewport';
import { mobileTrackMetrics } from '../motion/track-metrics';

/** Hunao's event dock follows its content, as requested for this game's varied decisions. */
export function useActionContentBudget(content: RefObject<HTMLDivElement>, selecting: boolean) {
  const { isMobile } = useMobileViewport();
  const [height, setHeight] = useState(selecting ? 66 : 230);
  useLayoutEffect(() => {
    const node = content.current, frame = node?.closest<HTMLElement>('[data-game-board-actions]');
    const panel = frame?.querySelector<HTMLElement>('[data-game-action-panel]'), primary = frame?.querySelector<HTMLElement>('[data-game-primary-action]');
    if (!isMobile || !node || !frame || !panel || !primary) return;
    const measure = () => {
      const css = getComputedStyle(frame), inner = getComputedStyle(panel);
      const copyHeight = selecting ? 0 : node.getBoundingClientRect().height;
      const natural = Math.ceil(copyHeight + primary.getBoundingClientRect().height + parseFloat(css.paddingTop) + parseFloat(css.paddingBottom) + parseFloat(css.borderTopWidth) + parseFloat(css.borderBottomWidth) + (selecting ? 0 : parseFloat(inner.rowGap) || 0));
      const layout = frame.closest<HTMLElement>('[data-game-board-action-layout]')!;
      const layoutCss = getComputedStyle(layout), minimumBoard = selecting ? 140 : mobileTrackMetrics(layout.getBoundingClientRect().width, window.innerHeight, true).minimumHeight;
      const limit = layout.getBoundingClientRect().height - minimumBoard - (parseFloat(layoutCss.rowGap) || 0);
      const next = selecting ? natural : Math.min(natural, Math.max(100, limit));
      setHeight(before => Math.abs(before - next) < 1 ? before : next);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(node); observer.observe(frame); observer.observe(primary); observer.observe(frame.closest<HTMLElement>('[data-game-board-action-layout]')!);
    window.addEventListener('resize', measure);
    measure(); return () => { observer.disconnect(); window.removeEventListener('resize', measure); };
  }, [content, isMobile, selecting]);
  return { normal: height, compact: height };
}
