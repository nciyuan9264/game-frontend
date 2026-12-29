import { useEffect, useRef, useState, type RefObject } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Heart, Shield } from 'lucide-react';
import { GardenCard as PlayingCard } from '../../components/GardenCard';
import type { LetterMotion } from './presentation';
import styles from './index.module.less';

type Point = { x: number; y: number };
type Positioned = LetterMotion & { from: Point; to: Point };
type Particle = Point & { vx: number; vy: number; age: number; life: number; size: number; angle: number; color: string; shape: number };
const palette = ['#e88665', '#eabf58', '#94b394', '#f0aeae', '#fff9e1'];

export function Effects({ motions, root, self }: { motions: LetterMotion[]; root: RefObject<HTMLDivElement>; self: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const [positioned, setPositioned] = useState<Positioned[]>([]);
  useEffect(() => {
    const node = root.current;
    if (!node || reduced || document.hidden) { setPositioned([]); return; }
    const bounds = node.getBoundingClientRect();
    const point = (id?: string, deck = false): Point => {
      const anchor = deck ? node.querySelector('[data-ll-deck]')
        : id === self ? node.querySelector('[data-ll-hand]')
          : [...node.querySelectorAll<HTMLElement>('[data-ll-player]')].find(item => item.dataset.llPlayer === id);
      const rect = anchor?.getBoundingClientRect();
      return rect && rect.width ? { x: rect.x + rect.width / 2 - bounds.x, y: rect.y + rect.height / 2 - bounds.y }
        : { x: bounds.width / 2, y: bounds.height * .42 };
    };
    setPositioned(motions.map(item => ({ ...item,
      from: item.kind === 'draw' ? point(undefined, true) : point(item.actor),
      to: item.kind === 'draw' ? point(item.actor) : item.target ? point(item.target) : point(undefined, true),
    })));
  }, [motions, reduced, root, self]);

  useEffect(() => {
    const el = canvas.current;
    if (!el || reduced || !positioned.length || document.hidden) return;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    const resize = () => {
      const rect = el.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.round(rect.width * dpr); el.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const observer = new ResizeObserver(resize); observer.observe(el);
    const particles: Particle[] = [];
    let frame = 0, last = 0, elapsed = 0, burst = false;
    const draw = (time: number) => {
      if (document.hidden) { clear(); return; }
      const dt = Math.min(last ? time - last : 16, 40); last = time; elapsed += dt;
      if (!burst && elapsed >= 560) {
        burst = true;
        for (const item of positioned.filter(item => item.kind !== 'miss' && item.kind !== 'out')) {
          const center = item.kind === 'favor' || item.kind === 'protect' ? item.from : item.to;
          const count = item.kind === 'favor' ? 40 : item.kind === 'hit' ? 24 : 18;
          for (let i = 0; i < count && particles.length < 96; i++) {
            const angle = Math.random() * Math.PI * 2, speed = 30 + Math.random() * 105;
            particles.push({ ...center, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 30,
              age: 0, life: 450 + Math.random() * 500, size: 2 + Math.random() * 4,
              angle, color: palette[i % palette.length], shape: i % 3 });
          }
        }
      }
      ctx.clearRect(0, 0, el.width, el.height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]; p.age += dt;
        if (p.age >= p.life) { particles.splice(i, 1); continue; }
        p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000; p.vy += 65 * dt / 1000; p.angle += dt / 900;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
        ctx.globalAlpha = Math.min(1, (p.life - p.age) / 250); ctx.fillStyle = p.color;
        const z = p.size; ctx.beginPath();
        if (p.shape === 0) {
          ctx.moveTo(0, z); ctx.bezierCurveTo(-2 * z, 0, -z, -1.8 * z, 0, -.6 * z);
          ctx.bezierCurveTo(z, -1.8 * z, 2 * z, 0, 0, z);
        } else if (p.shape === 1) ctx.ellipse(0, 0, z, z * 1.6, .45, 0, Math.PI * 2);
        else { for (let k=0;k<8;k++) { const angle=k*Math.PI/4; const radius=k%2 ? z*.35 : z*1.4; const x=Math.cos(angle)*radius,y=Math.sin(angle)*radius; if(k===0)ctx.moveTo(x,y);else ctx.lineTo(x,y); } ctx.closePath(); }
        ctx.fill(); ctx.restore();
      }
      el.dataset.llParticleCount = String(particles.length);
      if (elapsed < 1550) frame = requestAnimationFrame(draw); else clear();
    };
    const clear = () => { cancelAnimationFrame(frame); ctx.clearRect(0, 0, el.width, el.height); el.dataset.llParticleCount = '0'; };
    const visibility = () => { if (document.hidden) { clear(); setPositioned([]); } };
    frame = requestAnimationFrame(draw); document.addEventListener('visibilitychange', visibility);
    return () => { clear(); observer.disconnect(); document.removeEventListener('visibilitychange', visibility); };
  }, [positioned, reduced]);

  const feedback = positioned.find(item => item.kind === 'hit' || item.kind === 'miss');
  return <div className={styles.effects} aria-hidden="true" data-ll-effects>
    <canvas ref={canvas} data-ll-particles data-ll-particle-count="0" />
    {!reduced && feedback && <motion.div key={feedback.id} className={styles.publicFeedback} data-ll-public-feedback
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: [0,1,1,0], y: 0 }} transition={{ duration: 1.45, times: [0,.15,.8,1] }}>
      <Heart size={17} />{feedback.kind === 'hit' ? '猜中了，心事揭晓' : '这次没猜中，留意新的线索'}</motion.div>}
    {!reduced && positioned.map(item => item.kind === 'draw' || item.kind === 'play'
      ? <motion.div className={styles.flying} key={item.id} data-ll-flight={item.kind}
        initial={{ x: item.from.x, y: item.from.y, opacity: 0, rotate: -8 }}
        animate={{ x: [item.from.x, (item.from.x + item.to.x) / 2 + 25, item.to.x],
          y: [item.from.y, Math.min(item.from.y, item.to.y) - 35, item.to.y], opacity: [0, 1, 0], rotate: [-8, 6, 0] }}
        transition={{ duration: .56, times: [0, .45, 1], ease: 'easeOut' }}>
        {item.kind === 'play' && item.rank != null ? <PlayingCard rank={item.rank} compact /> : <span className={styles.letter}><Heart size={14} /></span>}
      </motion.div>
      : item.kind === 'favor' || item.kind === 'protect' ? <motion.span key={item.id} className={styles.reward}
        initial={{ x: item.from.x, y: item.from.y, opacity: 0 }}
        animate={{ y: item.from.y - 35, opacity: [0, 1, 1, 0] }} transition={{ duration: 1.2 }}>
        {item.kind === 'favor' ? <><Heart size={18} fill="currentColor" />+{item.amount}</> : <Shield size={26} />}
      </motion.span> : null)}
  </div>;
}
