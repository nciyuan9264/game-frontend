import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

const FIT_TOLERANCE = 2;
// Compact the phase/legend before collapsing the market (23px beyond level 2).
const ESTIMATED_LEVEL_SAVINGS = [0, 32, 92, 115, 246];

function safeRequestAnimationFrame(callback: FrameRequestCallback) {
  if (typeof window.requestAnimationFrame === 'function') return window.requestAnimationFrame(callback);
  return window.setTimeout(() => callback(performance.now()), 16);
}

function safeCancelAnimationFrame(id: number) {
  if (typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(id);
  else window.clearTimeout(id);
}

function fitLevelForOverflow(overflow: number) {
  if (overflow <= 0) return 0;
  if (overflow <= ESTIMATED_LEVEL_SAVINGS[1]) return 1;
  if (overflow <= ESTIMATED_LEVEL_SAVINGS[2]) return 2;
  if (overflow <= ESTIMATED_LEVEL_SAVINGS[3]) return 3;
  return 4;
}

export function useMobilePlayFit(enabled: boolean) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fitLevel, setFitLevel] = useState(0);
  const fitLevelRef = useRef(0);
  const frameRef = useRef<number>();

  const cancelMeasure = useCallback(() => {
    if (frameRef.current == null) return;
    safeCancelAnimationFrame(frameRef.current);
    frameRef.current = undefined;
  }, []);

  const measure = useCallback(() => {
    const node = containerRef.current;
    if (!enabled || !node) return;
    const bounds = node.getBoundingClientRect();
    const visibleBottom = Math.min(window.innerHeight - FIT_TOLERANCE,
      node.closest('[data-game-match-stage]')?.getBoundingClientRect().bottom ?? window.innerHeight - FIT_TOLERANCE);
    const css = getComputedStyle(node);
    const contentBottom = Math.max(node.children.length ? bounds.top : bounds.bottom, ...Array.from(node.children, child => child.getBoundingClientRect().bottom))
      + (parseFloat(css.paddingBottom) || 0);
    const baseBottom = contentBottom + ESTIMATED_LEVEL_SAVINGS[fitLevelRef.current];
    const overflow = baseBottom - visibleBottom;
    const nextLevel = fitLevelForOverflow(overflow);
    if (nextLevel === fitLevelRef.current) return;
    fitLevelRef.current = nextLevel;
    setFitLevel(nextLevel);
  }, [enabled]);

  const scheduleMeasure = useCallback(() => {
    if (!enabled) return;
    cancelMeasure();
    frameRef.current = safeRequestAnimationFrame(() => {
      frameRef.current = undefined;
      measure();
    });
  }, [cancelMeasure, enabled, measure]);

  useLayoutEffect(() => {
    if (enabled) {
      measure();
      return;
    }
    cancelMeasure();
    fitLevelRef.current = 0;
    setFitLevel(0);
  }, [cancelMeasure, enabled, measure]);

  useEffect(() => {
    if (!enabled) return undefined;
    const handleViewportChange = () => scheduleMeasure();
    const node = containerRef.current;
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(handleViewportChange);
    if (node) { observer?.observe(node); for (const child of node.children) observer?.observe(child); }
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('orientationchange', handleViewportChange);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('orientationchange', handleViewportChange);
    };
  }, [enabled, scheduleMeasure]);

  useEffect(() => () => cancelMeasure(), [cancelMeasure]);

  return { containerRef, fitLevel };
}
