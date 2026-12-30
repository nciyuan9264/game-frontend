import { useEffect, useState } from 'react';

/** Hold the completed animated artwork; a final snapshot opens immediately. */
export function useFinalEntrance(ended: boolean, animated: boolean, playing: boolean) {
  const [ready, setReady] = useState(ended);
  useEffect(() => {
    if (!ended) { setReady(false); return; }
    if (!animated || document.hidden) { setReady(true); return; }
    if (playing || ready) return;
    const timer = setTimeout(() => setReady(true), 2000);
    return () => clearTimeout(timer);
  }, [ended, animated, playing, ready]);
  return ready;
}
