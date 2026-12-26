import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export type Point = { x: number; y: number };
type Kind = 'spark' | 'paper' | 'ring' | 'flight' | 'number';
type Particle = {
  kind: Kind; x: number; y: number; vx: number; vy: number; size: number; color: string;
  age: number; life: number; rotation: number; spin: number; gravity: number;
  from?: Point; to?: Point; bend?: number; text?: string;
};
export type ParticleApi = {
  burst: (point: Point, kind: 'lock' | 'land' | 'select' | 'great' | 'yahtzee') => void;
  score: (from: Point, to: Point, amount: number, big: boolean) => void;
  clear: () => void;
};
const palette = ['#9c80df', '#f4b55a', '#f48a72', '#79c8b0', '#c6b4ed'];
const random = (a: number, b: number) => a + Math.random() * (b - a);
const ease = (p: number) => 1 - (1 - p) ** 3;

export const PlayParticles = forwardRef<ParticleApi, { reduced: boolean }>(function PlayParticles({ reduced }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pool = useRef<Particle[]>([]);
  const frame = useRef(0);
  const last = useRef(0);
  const size = useRef({ width: 390, height: 844, dpr: 1 });
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  const drawRef = useRef<(now: number) => void>(() => {});

  function start() {
    if (!frame.current && !document.hidden && pool.current.length) {
      last.current = performance.now();
      frame.current = requestAnimationFrame(now => drawRef.current(now));
    }
  }
  function add(p: Partial<Particle> & { kind: Kind; x: number; y: number }) {
    pool.current.push({ vx: 0, vy: 0, size: 4, color: palette[0], age: 0, life: 750,
      rotation: random(0, Math.PI * 2), spin: random(-3, 3), gravity: 0, ...p });
    if (pool.current.length > 140) pool.current.splice(0, pool.current.length - 140);
  }
  function clear() {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    pool.current = [];
    const el = canvas.current;
    el?.getContext('2d')?.clearRect(0, 0, el.width, el.height);
    if (el) el.dataset.particles = '0';
  }
  function burst(point: Point, kind: 'lock' | 'land' | 'select' | 'great' | 'yahtzee') {
    if (reducedRef.current || document.hidden) return;
    const grand = kind === 'yahtzee';
    const big = grand || kind === 'great';
    const count = grand ? 68 : big ? 36 : kind === 'lock' ? 15 : kind === 'land' ? 8 : 9;
    const colors = big ? palette : kind === 'land' ? ['#b7a1e3', '#d7c9ef', '#fffcf6'] : ['#9c80df', '#e8b757', '#c5b2ea'];
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const angle = big ? side < 0 ? random(-Math.PI*.83,-Math.PI*.54) : random(-Math.PI*.46,-Math.PI*.17) : random(0,Math.PI*2);
      const speed = big ? random(60, grand ? 280 : 190) : random(25, 80);
      add({ kind: big && i % 3 ? 'paper' : 'spark', x: point.x + (big ? side*Math.min(size.current.width*.34,128) : 0) + random(-9,9), y: point.y + (big?30:0) + random(-6,6),
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, size: big ? random(3, 7) : random(2, 4),
        color: colors[i % colors.length], life: big ? random(1400, grand ? 2600 : 1950) : random(420, 780),
        gravity: big ? 220 : 25, spin: random(-5, 5) });
    }
    add({ kind: 'ring', ...point, size: big ? 40 : 13, life: big ? 850 : 420, color: big ? '#eebf68' : '#ab90da' });
    start();
  }
  function score(from: Point, to: Point, amount: number, big: boolean) {
    if (reducedRef.current || document.hidden || amount === 0) return;
    const count = big ? 16 : 10;
    for (let i = 0; i < count; i++) {
      add({ kind: 'flight', ...from, from: {x: from.x + random(-15,15), y: from.y + random(-6,6)}, to,
        bend: random(-65, 65), age: -i * 28, life: 760, size: random(2.5, 4.5), color: i % 2 ? '#b494e2' : '#ecc16c' });
    }
    add({ kind: 'number', ...from, from, to, bend: 25, age: -65, life: 900,
      size: big ? 28 : 24, color: '#7b55bb', text: `+${amount}` });
    start();
  }
  useImperativeHandle(ref, () => ({ burst, score, clear }), []);

  drawRef.current = (now: number) => {
    frame.current = 0;
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const dt = Math.min(32, Math.max(0, now - last.current));
    last.current = now;
    const { width, height, dpr } = size.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const origin=canvas.current!.getBoundingClientRect();
    const protectedText=Array.from(canvas.current!.parentElement?.querySelectorAll('.yz-moment-copy,.yz-moment-amount,.yz-moment-medal')||[]).map(el=>{
      const b=el.getBoundingClientRect();return {x:b.left-origin.left-6,y:b.top-origin.top-5,w:b.width+12,h:b.height+10};
    });
    pool.current = pool.current.filter(p => p.age < p.life);
    for (const p of pool.current) {
      p.age += dt;
      if (p.age < 0) continue;
      const progress = Math.min(1, p.age / p.life);
      p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000;
      p.vy += p.gravity * dt / 1000; p.rotation += p.spin * dt / 1000;
      ctx.save();
      if(protectedText.length) {
        ctx.beginPath();ctx.rect(0,0,width,height);protectedText.forEach(b=>ctx.rect(b.x,b.y,b.w,b.h));ctx.clip('evenodd');
      }
      ctx.fillStyle = p.color; ctx.strokeStyle = p.color;
      ctx.globalAlpha = Math.min(1, (1 - progress) * 3);
      if ((p.kind === 'flight' || p.kind === 'number') && p.from && p.to) {
        const t = ease(progress);
        const cx = (p.from.x + p.to.x) / 2 + (p.bend || 0);
        const cy = p.from.y - 170;
        const x = (1-t)**2*p.from.x + 2*(1-t)*t*cx + t*t*p.to.x;
        const y = (1-t)**2*p.from.y + 2*(1-t)*t*cy + t*t*p.to.y;
        ctx.translate(x,y);
        if (p.kind === 'number') {
          const scale = .7 + Math.sin(progress * Math.PI) * .4;
          ctx.scale(scale,scale); ctx.font = `750 ${p.size}px Inter, system-ui, sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.lineWidth = 4; ctx.strokeStyle = '#fffaf2'; ctx.strokeText(p.text || '',0,0); ctx.fillText(p.text || '',0,0);
        } else {
          ctx.beginPath(); ctx.arc(0,0,p.size * (1-progress*.6),0,Math.PI*2); ctx.fill();
        }
      } else if (p.kind === 'ring') {
        ctx.globalAlpha = (1-progress)*.6; ctx.lineWidth = 2*(1-progress)+.2;
        ctx.beginPath(); ctx.ellipse(p.x,p.y,p.size+progress*40,(p.size+progress*40)*.6,0,0,Math.PI*2); ctx.stroke();
      } else {
        ctx.translate(p.x,p.y); ctx.rotate(p.rotation);
        if (p.kind === 'paper') {
          ctx.scale(Math.max(.15,Math.abs(Math.cos(p.age / 120))),1);
          ctx.fillRect(-p.size/2,-p.size,p.size,p.size*1.8);
        } else {
          const s = p.size*(1-progress*.5);
          ctx.beginPath(); ctx.moveTo(0,-s*1.5); ctx.quadraticCurveTo(s*.2,-s*.2,s*1.5,0);
          ctx.quadraticCurveTo(s*.2,s*.2,0,s*1.5); ctx.quadraticCurveTo(-s*.2,s*.2,-s*1.5,0);
          ctx.quadraticCurveTo(-s*.2,-s*.2,0,-s*1.5); ctx.fill();
        }
      }
      ctx.restore();
    }
    if (canvas.current) canvas.current.dataset.particles = String(pool.current.length);
    if (pool.current.length && !document.hidden) frame.current = requestAnimationFrame(now => drawRef.current(now));
  };

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const resize = () => {
      const b = el.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size.current = { width: b.width, height: b.height, dpr };
      el.width = Math.round(b.width*dpr); el.height = Math.round(b.height*dpr);
      start();
    };
    const observer = new ResizeObserver(resize); observer.observe(el); resize();
    const visibility = () => { if (document.hidden) clear(); };
    document.addEventListener('visibilitychange',visibility);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange',visibility); clear(); };
  }, []);
  useEffect(() => { if (reduced) clear(); },[reduced]);
  return <canvas ref={canvas} className="yz-motion-particles" aria-hidden="true" data-particles="0" />;
});
