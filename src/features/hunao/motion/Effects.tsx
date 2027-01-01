import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import { createParticleRenderer, type Burst, type Command, type Trail } from './particle-renderer';

interface EffectAPI { prepare: (element: HTMLElement) => void; burst: (burst: Burst) => void; trail: (trail: Trail) => void; clear: () => void }
const silent: EffectAPI = { prepare: () => {}, burst: () => {}, trail: () => {}, clear: () => {} };
const EffectsContext = createContext<EffectAPI>(silent);
export const useHunaoEffects = () => useContext(EffectsContext);

export function HunaoEffects({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLCanvasElement>(null), listener = useRef<(command: Command) => void>(), prepared = useRef(new Set<HTMLElement>());
  const reduced = !!useReducedMotion();
  const api = useMemo<EffectAPI>(() => ({
    prepare: value => { prepared.current.add(value); listener.current?.({ type: 'prepare', value }); },
    burst: value => listener.current?.({ type: 'burst', value }),
    trail: value => listener.current?.({ type: 'trail', value }),
    clear: () => listener.current?.({ type: 'clear' }),
  }), []);
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return;
    const renderer = createParticleRenderer(canvas, reduced); if (!renderer) return;
    listener.current = renderer.dispatch;
    for (const element of prepared.current) { if (element.isConnected) renderer.dispatch({ type: 'prepare', value: element }); else prepared.current.delete(element); }
    return () => { listener.current = undefined; renderer.dispose(); };
  }, [reduced]);
  return <EffectsContext.Provider value={api}><div className="hn-effects-root">{children}<canvas ref={ref} className="hn-particles" aria-hidden="true" data-active="false" data-particles="0" /></div></EffectsContext.Provider>;
}
