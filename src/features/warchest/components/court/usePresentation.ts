import { useEffect, useRef, useState } from 'react';
import type { Game } from '../../model';
import type { Effect } from './model';
import { effectDuration } from './choreography';
import { confirmedEffects } from './transitions';
export type Presentation = { game: Game; effect?: Effect; start: number };
export function usePresentation(game: Game, enabled: boolean, reduced: boolean, interrupted: boolean) {
  const latest = useRef(game), previous = useRef(game);
  const queue = useRef<Presentation[]>([]), active = useRef(false);
  const [frame,setFrame] = useState<Presentation>({game,start:0});
  latest.current=game;
  useEffect(()=>{
    const before=previous.current;previous.current=game;
    const effects=enabled && !reduced && !interrupted && !document.hidden ? confirmedEffects(before,game) : [];
    if (!effects.length) {
      // Same-snapshot renders don't interrupt motion. Resync, hidden page and connection loss do.
      if (game.log[0]?.id!==before.log[0]?.id || !enabled || reduced || interrupted || document.hidden) {
        queue.current=[];active.current=false;setFrame({game,start:0});
      } else if (!active.current) setFrame({game,start:0});
      return;
    }
    if (queue.current.length+effects.length>5) {
      queue.current=[];active.current=false;setFrame({game,start:0});return;
    }
    queue.current.push(...effects.map(effect=>({game,effect,start:0})));
    if (!active.current) {
      active.current=true;setFrame({...queue.current.shift()!,start:performance.now()});
    }
  },[game,enabled,reduced,interrupted]);
  useEffect(()=>{
    if (!frame.effect) return;
    const timer=window.setTimeout(()=>{
      const next=queue.current.shift();active.current=!!next;
      setFrame(next ? {...next,start:performance.now()} : {game:latest.current,start:0});
    },Math.max(0,effectDuration(frame.effect,reduced)-(performance.now()-frame.start)));
    return()=>window.clearTimeout(timer);
  },[frame,reduced]);
  useEffect(()=>{
    const stop=()=>{if(document.hidden){queue.current=[];active.current=false;previous.current=latest.current;setFrame({game:latest.current,start:0});}};
    document.addEventListener('visibilitychange',stop);return()=>document.removeEventListener('visibilitychange',stop);
  },[]);
  return frame;
}
