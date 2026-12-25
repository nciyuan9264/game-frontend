import { useSyncExternalStore, type CSSProperties } from 'react';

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
export function viewportStyle(viewport: ReturnType<typeof useGameViewport>): CSSProperties & Record<`--game-visible-${string}`, string> {
  return { '--game-visible-height': `${viewport.height}px`, '--game-visible-top': `${viewport.offsetTop}px` };
}
