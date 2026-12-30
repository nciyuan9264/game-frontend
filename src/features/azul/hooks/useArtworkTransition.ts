import { useLayoutEffect, useRef, type RefObject } from 'react';

/** Preserve the board instance and geometry while a different artwork appears. */
export function useArtworkTransition(ref: RefObject<HTMLElement>, playerID: string, enabled: boolean) {
  const previous = useRef(playerID);
  useLayoutEffect(() => {
    const changed = previous.current !== playerID;
    previous.current = playerID;
    const node = ref.current;
    if (!changed || !enabled || !node || document.hidden || typeof node.animate !== 'function') return;
    const animation = node.animate([
      { opacity: .25, filter: 'brightness(1.08)' },
      { opacity: 1, filter: 'brightness(1)' },
    ], { duration: 360, easing: 'cubic-bezier(.2,.75,.3,1)' });
    node.dataset.azulArtworkTransition = 'running';
    const clear = () => { delete node.dataset.azulArtworkTransition; };
    void animation.finished.then(clear, clear);
    return () => { animation.cancel(); clear(); };
  }, [ref, playerID, enabled]);
}
