import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';

type EffectKind = 'select' | 'dust' | 'rocket' | 'power' | 'score' | 'finish';
interface Burst { element: HTMLElement; kind: EffectKind; color?: string; count?: number }
interface Trail extends Burst { duration: number }
interface EffectAPI { burst: (burst: Burst) => void; trail: (trail: Trail) => void; clear: () => void }
type Command = { type: 'burst'; value: Burst } | { type: 'trail'; value: Trail } | { type: 'clear' };
const silent: EffectAPI = { burst: () => {}, trail: () => {}, clear: () => {} };
const EffectsContext = createContext<EffectAPI>(silent);
export const useHunaoEffects = () => useContext(EffectsContext);

interface Particle {
  x: number; y: number; vx: number; vy: number; life: number; age: number;
  size: number; angle: number; spin: number; color: string; kind: EffectKind;
  shape: 'dot' | 'star' | 'ribbon' | 'ring'; clip: DOMRect;
}
export function HunaoEffects({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLCanvasElement>(null), listener = useRef<(command: Command) => void>();
  const reduced = !!useReducedMotion();
  const api = useMemo<EffectAPI>(() => ({
    burst: value => listener.current?.({ type: 'burst', value }),
    trail: value => listener.current?.({ type: 'trail', value }),
    clear: () => listener.current?.({ type: 'clear' }),
  }), []);
  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let particles: Particle[] = [], trails: (Trail & { started: number; last: number })[] = [];
    let raf = 0, last = 0, width = 0, height = 0, seed = 0x71e7345;
    const random = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
    const palette = ['#e8795e', '#86a33d', '#b399d5', '#edbb47', '#dce875', '#498c8c'];
    const resize = () => {
      const rect = canvas.getBoundingClientRect(); width = rect.width; height = rect.height;
      const dpr = Math.min(devicePixelRatio || 1, width < 768 ? 1.5 : 2);
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const clear = () => {
      cancelAnimationFrame(raf); raf = 0; last = 0; particles = []; trails = [];
      ctx.clearRect(0, 0, width, height); canvas.dataset.active = 'false'; canvas.dataset.particles = '0';
    };
    const start = () => { if (!raf && !document.hidden && !reduced) { canvas.dataset.active = 'true'; raf = requestAnimationFrame(draw); } };
    const spawn = ({ element, kind, color, count }: Burst) => {
      if (reduced || document.hidden || !element.isConnected) return;
      const origin = canvas.getBoundingClientRect(), rect = element.getBoundingClientRect();
      const owner = element.closest<HTMLElement>('[data-game-board-area], [data-game-final-result]') ?? canvas.parentElement!;
      const clip = owner.getBoundingClientRect();
      const x = rect.x + rect.width / 2 - origin.x, y = rect.y + rect.height / 2 - origin.y;
      const limit = width < 768 ? 150 : 300, celebration = kind === 'finish', moving = kind === 'dust' || kind === 'rocket';
      const total = Math.min(count ?? (celebration ? 80 : moving ? 4 : 22), limit);
      for (let i = 0; i < total; i++) {
        const angle = celebration ? -Math.PI * (.15 + random() * .7) : random() * Math.PI * 2;
        const force = celebration ? 150 + random() * 260 : moving ? 15 + random() * 50 : 45 + random() * 90;
        particles.push({ x, y: y + (moving ? 8 : 0), vx: Math.cos(angle) * force, vy: Math.sin(angle) * force - (moving ? 16 : 0),
          life: celebration ? 1500 + random() * 600 : moving ? 260 + random() * 240 : 580 + random() * 420,
          age: 0, size: celebration ? 3 + random() * 4 : moving ? 1.5 + random() * 2 : 3 + random() * 2,
          angle: random() * Math.PI * 2, spin: (random() - .5) * 12, kind,
          color: color ?? (kind === 'rocket' ? ['#f9c646', '#f0834e', '#fff0a1'][i % 3] : kind === 'score' ? '#d9a623' : kind === 'dust' ? '#9cae71' : palette[i % palette.length]),
          shape: celebration ? i % 6 === 0 ? 'star' : 'ribbon' : moving ? 'dot' : i % 4 === 0 ? 'star' : 'dot', clip });
      }
      if (!moving) particles.push({ x, y, vx: 0, vy: 0, age: 0, life: 600, size: 5, angle: 0, spin: 0, color: color ?? '#a5bc49', kind, shape: 'ring', clip });
      if (particles.length > limit) particles.splice(0, particles.length - limit);
      canvas.dataset.kind = kind; canvas.dataset.particles = String(particles.length); start();
    };
    function draw(now: number) {
      raf = 0;
      const dt = Math.min(34, last ? now - last : 16); last = now;
      ctx!.clearRect(0, 0, width, height);
      trails = trails.filter(t => t.element.isConnected && now - t.started < t.duration);
      for (const trail of trails) if (now - trail.last > 36) { trail.last = now; spawn({ ...trail, count: trail.kind === 'rocket' ? 4 : 2 }); }
      particles = particles.filter(p => p.age < p.life);
      const origin = canvas!.getBoundingClientRect();
      for (const p of particles) {
        p.age += dt; const t = p.age / p.life, step = dt / 1000;
        p.vx *= Math.pow(p.kind === 'dust' || p.kind === 'rocket' ? .97 : .99, dt / 16);
        p.vy += (p.kind === 'finish' ? 245 : p.kind === 'dust' || p.kind === 'rocket' ? -20 : 140) * step;
        p.x += p.vx * step; p.y += p.vy * step; p.angle += p.spin * step;
        ctx!.save(); ctx!.beginPath(); ctx!.rect(p.clip.x - origin.x, p.clip.y - origin.y, p.clip.width, p.clip.height); ctx!.clip();
        ctx!.translate(p.x, p.y); ctx!.rotate(p.angle); ctx!.globalAlpha = Math.max(0, Math.min(1, (1 - t) * 2.6)); ctx!.fillStyle = p.color; ctx!.strokeStyle = p.color;
        if (p.shape === 'ring') { ctx!.lineWidth = 2.5 * (1 - t); ctx!.beginPath(); ctx!.arc(0, 0, 8 + t * 35, 0, Math.PI * 2); ctx!.stroke(); }
        else if (p.shape === 'ribbon') { ctx!.scale(1, Math.cos(p.age / 85) * .65 + .35); ctx!.fillRect(-p.size / 2, -p.size, p.size, p.size * 2); }
        else if (p.shape === 'star') { ctx!.beginPath(); for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, r = j % 2 ? p.size * .3 : p.size * 1.5; ctx!.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx!.closePath(); ctx!.fill(); }
        else { ctx!.beginPath(); ctx!.arc(0, 0, p.size * (1 - t * .6), 0, Math.PI * 2); ctx!.fill(); }
        ctx!.restore();
      }
      canvas!.dataset.particles = String(particles.length);
      if (particles.length || trails.length) { if (!raf) raf = requestAnimationFrame(draw); }
      else { last = 0; canvas!.dataset.active = 'false'; }
    }
    listener.current = command => {
      if (command.type === 'clear') clear();
      else if (command.type === 'burst') spawn(command.value);
      else if (!reduced && !document.hidden) { trails.push({ ...command.value, started: performance.now(), last: 0 }); start(); }
    };
    const visibility = () => { if (document.hidden) clear(); };
    resize(); const observer = new ResizeObserver(resize); observer.observe(canvas);
    document.addEventListener('visibilitychange', visibility);
    return () => { clear(); listener.current = undefined; observer.disconnect(); document.removeEventListener('visibilitychange', visibility); };
  }, [reduced]);
  return <EffectsContext.Provider value={api}><div className="hn-effects-root">{children}<canvas ref={ref} className="hn-particles" aria-hidden="true" data-active="false" data-particles="0" /></div></EffectsContext.Provider>;
}
