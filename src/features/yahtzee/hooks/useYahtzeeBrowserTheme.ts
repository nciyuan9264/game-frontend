import { useEffect } from 'react';
import { getGameUIConfig } from '@/features/game-core/ui/registry';

let owners = 0;
let previous = '';

/** Loading and the shell share the browser color without restoring it between requests. */
export function useYahtzeeBrowserTheme() {
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) return;
    if (owners++ === 0) {
      previous = meta.content;
      meta.content = getGameUIConfig('yahtzee').theme.background;
    }
    return () => { if (--owners === 0) meta.content = previous; };
  }, []);
}
