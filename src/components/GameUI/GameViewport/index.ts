import { createContext, useContext, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';

const server = { width: 1024, height: 768, offsetTop: 0 };
let cached = server;
function read() {
  if (typeof window === 'undefined') return server;
  const visual = window.visualViewport;
  const height = visual && Math.abs(visual.scale - 1) < .01
    ? Math.min(window.innerHeight, visual.height) : window.innerHeight;
  const offsetTop = visual && Math.abs(visual.scale - 1) < .01 ? visual.offsetTop : 0;
  if (cached.width !== window.innerWidth || cached.height !== height || cached.offsetTop !== offsetTop)
    cached = { width: window.innerWidth, height, offsetTop };
  return cached;
}
function subscribe(notify: () => void) {
  const changed = () => { read(); notify(); };
  window.addEventListener('resize', changed);
  window.visualViewport?.addEventListener('resize', changed);
  window.visualViewport?.addEventListener('scroll', changed);
  return () => {
    window.removeEventListener('resize', changed);
    window.visualViewport?.removeEventListener('resize', changed);
    window.visualViewport?.removeEventListener('scroll', changed);
  };
}
export function useGameViewport() { return useSyncExternalStore(subscribe, read, () => server); }
export const GameSurfaceViewportContext = createContext<{ width: number; height: number } | undefined>(undefined);
/** Measure the space allocated by the parent, including a bounded desktop frame. */
export function useGameElementSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<{ width: number; height: number }>();
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => {
      const css = getComputedStyle(node);
      const next = {
        width: node.clientWidth - (parseFloat(css.paddingLeft) || 0) - (parseFloat(css.paddingRight) || 0),
        height: node.clientHeight - (parseFloat(css.paddingTop) || 0) - (parseFloat(css.paddingBottom) || 0),
      };
      if (!next.width || !next.height) return;
      setSize(previous => previous?.width === next.width && previous?.height === next.height ? previous : next);
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
    observer?.observe(node);
    window.addEventListener('resize', measure);
    return () => { observer?.disconnect(); window.removeEventListener('resize', measure); };
  }, []);
  return { ref, size };
}
export function useGameSurfaceViewport() {
  const viewport = useGameViewport();
  const surface = useContext(GameSurfaceViewportContext);
  return surface ? { ...viewport, ...surface } : viewport;
}
export function viewportStyle(viewport: ReturnType<typeof useGameViewport>): CSSProperties & Record<`--game-visible-${string}`, string> {
  return { '--game-visible-height': `${viewport.height}px`, '--game-visible-top': `${viewport.offsetTop}px` };
}
