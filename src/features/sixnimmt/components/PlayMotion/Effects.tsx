import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import { bullheads } from '../../model/cards';
import type { PlayStyle } from './model';

export interface EffectBox { x: number; y: number; width: number; height: number }
export interface EffectsAPI {
  fly: (card: number, from: EffectBox, to: EffectBox) => Promise<void>;
  collect: (cards: { card: number; box: EffectBox }[], to: EffectBox) => Promise<void>;
  burst: (box: EffectBox, kind: 'land' | 'penalty' | 'safe' | 'lock') => void;
  cancel: () => void;
}
interface Job { start: number; duration: number; draw: (progress: number, context: CanvasRenderingContext2D) => void; finish?: () => void }
const ease = (value: number) => 1 - (1 - value) ** 3;
const smooth = (value: number) => value * value * (3 - 2 * value);
const palette = { b: ['#99f8e5', '#c3a5ff', '#d9ecff'], c: ['#f2b546', '#e98c66', '#8aae88', '#80bfc6'] };
function drawCard(context: CanvasRenderingContext2D, card: number, width: number, height: number, style: PlayStyle) {
  const dark = style === 'b';
  context.fillStyle = dark ? '#202c42' : '#fffef7'; context.strokeStyle = dark ? '#91e4db' : '#a9b99a';
  context.lineWidth = 1.5; context.beginPath(); context.roundRect(-width / 2, -height / 2, width, height, 5); context.fill(); context.stroke();
  context.fillStyle = dark ? '#cdfff5' : '#354b3d'; context.textAlign = 'center'; context.textBaseline = 'middle';
  context.font = '800 ' + Math.min(width * (card >= 100 ? .45 : .6), height * .42) + 'px Arial'; context.fillText(String(card), 0, -height * .08);
  context.font = '600 ' + Math.max(10, Math.min(13, width * .2)) + 'px Arial'; context.fillText('• ' + bullheads(card), 0, height * .27);
}

export const Effects = forwardRef<EffectsAPI, { style: PlayStyle; reduced: boolean }>(function Effects({ style, reduced }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null), jobs = useRef<Job[]>([]), frame = useRef(0), latest = useRef({ style, reduced });
  latest.current = { style, reduced };
  const dimensions = useRef({ width: 0, height: 0, dpr: 1 }), draw = useRef<(now: number) => void>(() => {});
  const wake = useCallback(() => { if (!frame.current && !document.hidden && jobs.current.length) frame.current = requestAnimationFrame(time => draw.current(time)); }, []);
  const add = useCallback((job: Job) => { if (!job.finish && jobs.current.filter(item => !item.finish).length >= 6) { const index = jobs.current.findIndex(item => !item.finish); jobs.current.splice(index, 1); } jobs.current.push(job); wake(); }, [wake]);
  const cancel = useCallback(() => {
    cancelAnimationFrame(frame.current); frame.current = 0;
    const pending = jobs.current; jobs.current = []; pending.forEach(job => job.finish?.());
    const node = canvas.current; node?.getContext('2d')?.clearRect(0, 0, node.width, node.height); if (node) { node.dataset.particles = '0'; node.dataset.flights = '0'; }
  }, []);
  useImperativeHandle(ref, () => ({
    cancel,
    fly(card, from, to) {
      if (latest.current.reduced || document.hidden || !canvas.current?.getContext('2d')) return Promise.resolve();
      const scheme = latest.current.style, duration = scheme === 'b' ? 1100 : 1200;
      return new Promise<void>(finish => add({ start: performance.now(), duration, finish, draw(progress, context) {
        const value = smooth(progress), ax = from.x + from.width / 2, ay = from.y + from.height / 2, bx = to.x + to.width / 2, by = to.y + to.height / 2;
        const arc = Math.sin(progress * Math.PI) * (scheme === 'c' ? 18 : 0), x = ax + (bx - ax) * value, y = ay + (by - ay) * value - arc;
        if (scheme === 'b') { const gradient = context.createLinearGradient(ax, ay, x, y); gradient.addColorStop(0, '#89fff000'); gradient.addColorStop(1, '#89fff060'); context.strokeStyle = gradient; context.lineWidth = 2; context.beginPath(); context.moveTo(ax, ay); context.lineTo(x, y); context.stroke(); }
        context.translate(x, y); context.rotate(Math.sin(progress * Math.PI) * .025);
        drawCard(context, card, to.width, to.height, scheme);
      } }));
    },
    collect(cards, to) {
      if (!cards.length || latest.current.reduced || document.hidden || !canvas.current?.getContext('2d')) return Promise.resolve();
      const scheme = latest.current.style, width = cards[0].box.width, height = cards[0].box.height;
      const x = cards.reduce((sum, item) => sum + item.box.x + item.box.width / 2, 0) / cards.length;
      const y = cards.reduce((sum, item) => sum + item.box.y + item.box.height / 2, 0) / cards.length;
      const gather = 550 + (cards.length - 1) * 50, hold = 200, lift = 650, duration = gather + hold + lift;
      return new Promise<void>(finish => add({ start: performance.now(), duration, finish, draw(progress, context) {
        const elapsed = progress * duration, departure = smooth(Math.max(0, Math.min(1, (elapsed - gather - hold) / lift)));
        for (const [index, item] of cards.entries()) {
          const merge = smooth(Math.max(0, Math.min(1, (elapsed - index * 50) / 550)));
          const offset = (index - (cards.length - 1) / 2) * 3;
          const ax = item.box.x + item.box.width / 2, ay = item.box.y + item.box.height / 2;
          const stackX = ax + (x + offset - ax) * merge, stackY = ay + (y + offset - ay) * merge;
          context.save(); context.translate(stackX + (to.x + to.width / 2 - stackX) * departure, stackY + (to.y + to.height / 2 - stackY) * departure);
          const scale = 1 - departure * .55; context.scale(scale, scale); context.globalAlpha = 1 - departure * .85;
          drawCard(context, item.card, width, height, scheme); context.restore();
        }
      } }));
    },
    burst(box, kind) {
      if (latest.current.reduced || document.hidden || !canvas.current?.getContext('2d')) return;
      const scheme = latest.current.style, colors = kind === 'penalty' ? ['#ed765f', '#ffb27a', '#f1a560'] : palette[scheme];
      const count = kind === 'safe' ? 32 : kind === 'penalty' ? 28 : kind === 'lock' ? 12 : 10;
      const bits = Array.from({ length: count }, (_, index) => ({ angle: Math.random() * Math.PI * 2, distance: 22 + Math.random() * (kind === 'safe' ? 70 : 36), size: 2 + Math.random() * 3, spin: Math.random() * 5, color: colors[index % colors.length] }));
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      add({ start: performance.now(), duration: kind === 'safe' ? 1000 : 700, draw(progress, context) {
        const value = ease(progress); context.strokeStyle = colors[0]; context.globalAlpha = (1 - progress) * .65; context.lineWidth = 1.5;
        context.beginPath(); context.arc(x, y, 10 + progress * 32, 0, Math.PI * 2); context.stroke();
        for (const bit of bits) { context.save(); context.translate(x + Math.cos(bit.angle) * bit.distance * value, y + Math.sin(bit.angle) * bit.distance * value + progress ** 2 * 24); context.rotate(bit.spin * progress); context.fillStyle = bit.color; context.fillRect(-bit.size / 2, -bit.size / 2, bit.size, bit.size * (scheme === 'c' ? 1.8 : .7)); context.restore(); }
      } });
    },
  }), [add, cancel]);
  draw.current = now => {
    frame.current = 0; const node = canvas.current, context = node?.getContext('2d'); if (!node || !context) return;
    const { width, height, dpr } = dimensions.current; context.setTransform(dpr, 0, 0, dpr, 0, 0); context.clearRect(0, 0, width, height);
    const pending = jobs.current; jobs.current = [];
    for (const job of pending) { const progress = Math.max(0, Math.min(1, (now - job.start) / job.duration)); context.save(); job.draw(progress, context); context.restore(); if (progress < 1) jobs.current.push(job); else job.finish?.(); }
    node.dataset.particles = String(jobs.current.filter(job => !job.finish).length); node.dataset.flights = String(jobs.current.filter(job => job.finish).length); wake();
  };
  useEffect(() => {
    const node = canvas.current; if (!node) return;
    const resize = () => { const box = node.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); dimensions.current = { width: box.width, height: box.height, dpr }; node.width = Math.round(box.width * dpr); node.height = Math.round(box.height * dpr); wake(); };
    resize(); const observer = new ResizeObserver(resize); observer.observe(node);
    const hide = () => { if (document.hidden) cancel(); }; document.addEventListener('visibilitychange', hide);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', hide); cancel(); };
  }, [cancel, wake]);
  useEffect(() => { if (reduced) cancel(); }, [reduced, cancel]);
  return <canvas ref={canvas} className="sn-motion-canvas" aria-hidden="true" data-sn-particles="true" data-particles="0" data-flights="0" />;
});
