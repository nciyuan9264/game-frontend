import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { GameSnapshot } from '../model/session';
import { chequeMoney, refund } from '../model/types';
import { propertyArtwork } from './play-properties';
import styles from './play.module.css';

export type PlayEvent = { key: string; kind: 'bid' | 'purchase' | 'lock' | 'reveal'; playerID: string; property?: number; amount?: number; returned?: number };
export function confirmedPlayEvents(before: GameSnapshot, next: GameSnapshot): PlayEvent[] {
  if (before.matchID !== next.matchID || next.seq <= before.seq || next.seq - before.seq > 1) return [];
  const fresh = next.roomData.actionLog.filter(a => a.id > (before.roomData.actionLog.at(-1)?.id ?? 0));
  const sale = next.roomData.sales.at(-1);
  const newSale = next.roomData.sales.length === before.roomData.sales.length + 1
    && sale?.round === next.roomData.round && next.roomData.gameStatus === 'sellReveal';
  if (fresh.length > next.roomData.playerOrder.length + 2) return [];
  const events: PlayEvent[] = [];
  for (const action of fresh) {
    const key = `${next.matchID}:${action.id}`;
    if (action.kind === 'bid') {
      const amount = Math.max(0, (action.amount ?? 0) - (before.playerData[action.playerID]?.bid ?? 0));
      if (amount) events.push({ key, kind: 'bid', playerID: action.playerID, amount });
    } else if ((action.kind === 'pass' || action.kind === 'winAuction') && action.property != null) {
      events.push({ key, kind: 'purchase', playerID: action.playerID, property: action.property,
        amount: action.paid, returned: action.kind === 'pass' ? refund(before.playerData[action.playerID]?.bid ?? next.playerData[action.playerID]?.bid ?? 0) : 0 });
    } else if (action.kind === 'lockSale' && !newSale) {
      events.push({ key, kind: 'lock', playerID: action.playerID,
        property: action.playerID === next.playerId ? next.playerData[action.playerID]?.lockedProperty : undefined });
    }
  }
  if (newSale && sale) for (const trade of sale.trades) events.push({ key: `${next.matchID}:sale:${sale.round}:${trade.playerID}`,
    kind: 'reveal', playerID: trade.playerID, property: trade.property, amount: trade.amount });
  return events;
}

export function useForSalePlayMotion(data: GameSnapshot, connected: boolean, epoch: number) {
  const [reduced, setReduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  const [events, setEvents] = useState<PlayEvent[]>([]);
  const previous = useRef<{ data: GameSnapshot; connected: boolean; epoch: number }>();
  const latest = useRef({ data, connected, epoch }); latest.current = { data, connected, epoch };
  useLayoutEffect(() => {
    const before = previous.current; previous.current = { data, connected, epoch };
    if (!before || !connected || !before.connected || epoch !== before.epoch || data.matchID !== before.data.matchID || document.hidden) {
      setEvents([]); return;
    }
    const fresh = confirmedPlayEvents(before.data, data);
    if (fresh.length) setEvents(fresh);
  }, [data, connected, epoch]);
  useEffect(() => {
    if (!events.length) return;
    const timer = setTimeout(() => setEvents([]), reduced ? 700 : 1800);
    return () => clearTimeout(timer);
  }, [events, reduced]);
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const update = () => { setReduced(media?.matches ?? false); setEvents([]); previous.current = latest.current; };
    media?.addEventListener('change', update);
    const visibility = () => { previous.current = latest.current; if (document.hidden) setEvents([]); };
    document.addEventListener('visibilitychange', visibility);
    return () => { media?.removeEventListener('change', update); document.removeEventListener('visibilitychange', visibility); };
  }, []);
  return { events, reduced };
}

type Point = { x: number; y: number };
type Particle = { kind: 'spark' | 'coin' | 'property' | 'cheque'; from: Point; to?: Point; property?: number; amount?: number; age: number; life: number; vx: number; vy: number; size: number; color: string; turn: number };
export function PlayParticles({ events, reduced, selfID, root }: { events: PlayEvent[]; reduced: boolean; selfID: string; root: RefObject<HTMLElement> }) {
  const canvas = useRef<HTMLCanvasElement>(null), pool = useRef<Particle[]>([]), frame = useRef(0), last = useRef(0);
  const images = useRef(new Map<string, HTMLImageElement>()), seen = useRef(new Set<string>());
  const draw = useRef<(time: number) => void>(() => {});
  const size = useRef({ width: 0, height: 0, dpr: 1 });
  const protectedAreas = useRef<Array<{ x: number; y: number; width: number; height: number }>>([]);
  const clear = () => { cancelAnimationFrame(frame.current); frame.current = 0; pool.current = []; canvas.current?.getContext('2d')?.clearRect(0, 0, canvas.current.width, canvas.current.height); if (canvas.current) canvas.current.dataset.particles = '0'; };
  const start = () => { if (!frame.current && pool.current.length && !document.hidden) { last.current = performance.now(); frame.current = requestAnimationFrame(t => draw.current(t)); } };
  useEffect(() => {
    const element = canvas.current; if (!element) return;
    const resize = () => {
      const host = root.current?.getBoundingClientRect(), scene = root.current?.querySelector('[data-game-match-viewport]')?.getBoundingClientRect();
      if (host && scene) { element.style.inset = 'auto'; element.style.left = `${scene.x - host.x}px`; element.style.top = `${scene.y - host.y}px`; element.style.width = `${scene.width}px`; element.style.height = `${scene.height}px`; }
      const b = element.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); size.current = { width: b.width, height: b.height, dpr }; element.width = Math.round(b.width * dpr); element.height = Math.round(b.height * dpr); start();
    };
    const observer = new ResizeObserver(resize); if (root.current) observer.observe(root.current); const scene = root.current?.querySelector('[data-game-match-viewport]'); if (scene) observer.observe(scene); resize();
    const visibility = () => { if (document.hidden) clear(); };
    document.addEventListener('visibilitychange', visibility);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', visibility); clear(); };
  }, []);
  useEffect(() => {
    if (reduced || document.hidden) { clear(); return; }
    const area = canvas.current?.getBoundingClientRect(); if (!area || !root.current) return;
    protectedAreas.current = Array.from(root.current.querySelectorAll('[data-fs-protected]')).map(el => { const b = el.getBoundingClientRect(); return { x: b.x - area.x - 3, y: b.y - area.y - 3, width: b.width + 6, height: b.height + 6 }; });
    const point = (element: Element | null, fallback: Point): Point => { const b = element?.getBoundingClientRect(); return b && b.width && b.height ? { x: b.x - area.x + b.width / 2, y: b.y - area.y + b.height / 2 } : fallback; };
    const hero = point(root.current.querySelector('[data-fs-hero]'), { x: area.width / 2, y: area.height * .45 });
    const wallet = point(root.current.querySelector('[data-fs-wallet]'), { x: area.width * .72, y: 28 });
    for (const event of events) {
      if (seen.current.has(event.key)) continue; seen.current.add(event.key);
      const player = Array.from(root.current.querySelectorAll('[data-fs-player]')).find(el => el.getAttribute('data-fs-player') === event.playerID);
      const destination = point(player ?? null, hero);
      const tile = event.property == null ? null : root.current.querySelector(`[data-fs-property="${event.property}"]`);
      const source = point(tile, hero);
      const count = event.kind === 'reveal' ? event.playerID === selfID && event.amount ? 34 : 12 : event.kind === 'purchase' ? event.playerID === selfID ? 28 : 12 : event.kind === 'lock' ? 10 : 14;
      const center = event.kind === 'bid' ? hero : event.kind === 'lock' ? destination : source;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2, speed = 35 + Math.random() * 85;
        pool.current.push({ kind: 'spark', from: { ...center }, age: 0, life: 700 + Math.random() * 500, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40, size: 2 + Math.random() * 3, color: ['#d6f590', '#b69ae9', '#7ce4ed', '#f4e9ff'][i % 4], turn: Math.random() * 6 });
      }
      if (event.kind === 'purchase' && event.property) pool.current.push({ kind: 'property', property: event.property, from: source, to: destination, age: -80, life: 850, vx: 0, vy: 0, size: 36, color: '#f3e8cd', turn: 0 });
      if (event.kind === 'reveal' && event.playerID === selfID) pool.current.push({ kind: 'cheque', amount: event.amount ?? 0, from: hero, to: destination, age: -120, life: 900, vx: 0, vy: 0, size: 36, color: '#f7f4ec', turn: 0 });
      const amount = event.kind === 'bid' ? event.amount : event.kind === 'purchase' ? event.returned : 0;
      if (amount && event.playerID === selfID) for (let i = 0; i < Math.min(18, Math.max(4, amount * 2)); i++) pool.current.push({ kind: 'coin', from: event.kind === 'bid' ? wallet : hero, to: event.kind === 'bid' ? hero : wallet, age: -i * 28, life: 800, vx: 0, vy: 0, size: 4, color: '#e8c17a', turn: 0 });
    }
    if (seen.current.size > 120) seen.current = new Set(events.map(e => e.key));
    if (pool.current.length > 160) pool.current.splice(0, pool.current.length - 160);
    start();
  }, [events, reduced, root, selfID]);
  draw.current = time => {
    frame.current = 0; const ctx = canvas.current?.getContext('2d'); if (!ctx) return;
    const dt = Math.min(32, time - last.current); last.current = time;
    const { width, height, dpr } = size.current; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, width, height);
    pool.current = pool.current.filter(p => p.age < p.life);
    for (const particle of pool.current) {
      particle.age += dt; if (particle.age < 0) continue;
      const progress = Math.min(1, particle.age / particle.life), ease = 1 - (1 - progress) ** 3;
      let x = particle.from.x, y = particle.from.y;
      if (particle.to) { const cx = (x + particle.to.x) / 2, cy = (y + particle.to.y) / 2 - Math.min(90, Math.abs(y - particle.to.y) * .22); x = (1 - ease) ** 2 * x + 2 * (1 - ease) * ease * cx + ease ** 2 * particle.to.x; y = (1 - ease) ** 2 * y + 2 * (1 - ease) * ease * cy + ease ** 2 * particle.to.y; }
      else { particle.from.x += particle.vx * dt / 1000; particle.from.y += particle.vy * dt / 1000; particle.vy += 80 * dt / 1000; }
      ctx.save(); ctx.globalAlpha = Math.min(1, (1 - progress) * 3); ctx.translate(x, y); ctx.fillStyle = particle.color;
      ctx.beginPath(); ctx.rect(-x, -y, width, height); for (const area of protectedAreas.current) ctx.rect(area.x - x, area.y - y, area.width, area.height); ctx.clip('evenodd');
      if (particle.kind === 'property' && particle.property) {
        const art = propertyArtwork(particle.property); let img = images.current.get(art.url);
        if (!img) { img = new Image(); img.src = art.url; images.current.set(art.url, img); }
        ctx.rotate(Math.sin(progress * Math.PI) * .15);
        if (img.complete && img.naturalWidth) { const sw = img.naturalWidth / art.cols, sh = img.naturalHeight / art.rows; ctx.drawImage(img, (art.slot % art.cols) * sw, (Math.floor(art.slot / art.cols) + art.shiftY) * sh, sw, sh * (1 - art.trimBottom), -24, -24, 48, 48 * (1 - art.trimBottom)); }
      } else if (particle.kind === 'cheque') { ctx.fillRect(-30, -16, 60, 32); ctx.strokeStyle = '#b49351'; ctx.strokeRect(-30, -16, 60, 32); ctx.fillStyle = '#294f43'; ctx.font = '600 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(chequeMoney(particle.amount ?? 0), 0, 4); }
      else if (particle.kind === 'coin') { ctx.beginPath(); ctx.ellipse(0, 0, 5, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#9a703d'; ctx.lineWidth = 1; ctx.stroke(); }
      else { ctx.rotate(particle.turn + progress); const s = particle.size * (1 - progress * .4); ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * .35, -s * .35); ctx.lineTo(s, 0); ctx.lineTo(s * .35, s * .35); ctx.lineTo(0, s); ctx.lineTo(-s * .35, s * .35); ctx.lineTo(-s, 0); ctx.lineTo(-s * .35, -s * .35); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }
    if (canvas.current) canvas.current.dataset.particles = String(pool.current.length);
    if (pool.current.length && !document.hidden) frame.current = requestAnimationFrame(t => draw.current(t));
  };
  return <canvas ref={canvas} className={styles.particles} data-fs-particles data-particles="0" aria-hidden="true" />;
}
