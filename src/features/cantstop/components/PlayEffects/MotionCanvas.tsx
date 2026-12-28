import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, type RefObject } from 'react';
import type { GameSnapshot } from '../../model/session';
import { playerColor } from '../../model/board';
import type { ClimbEvent } from './events';

type Point = { x: number; y: number };
type Path = { column: number; from: Point; to: Point };
type Burst = { point: Point; start: number; color: string; count: number; spread: number };
type Scene = { event: ClimbEvent; start: number; paths: Path[]; impact: boolean; color: string };
export type ClimbMotionApi = { land: (index: number) => void; clear: () => void };
const ease = (p: number) => 1 - (1 - Math.max(0, Math.min(1, p))) ** 3;

function pawn(ctx: CanvasRenderingContext2D, point: Point, radius: number, color: string, opacity: number) {
  ctx.save(); ctx.globalAlpha = opacity; ctx.shadowColor = '#0c201980'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
  ctx.fillStyle = '#fff4db'; ctx.beginPath(); ctx.arc(point.x, point.y, radius, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(point.x, point.y, Math.max(1, radius - 1.5), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff4db'; ctx.beginPath(); ctx.moveTo(point.x, point.y - radius * .6); ctx.lineTo(point.x + radius * .5, point.y + radius * .4); ctx.lineTo(point.x - radius * .5, point.y + radius * .4); ctx.closePath(); ctx.fill(); ctx.restore();
}
/** The prototype's impact shapes, placed on measured domain elements rather than a second board. */
function sparks(ctx: CanvasRenderingContext2D, burst: Burst, now: number) {
  const p = Math.max(0, Math.min(1, (now - burst.start) / 750)), age = ease(p);
  for (let i = 0; i < burst.count; i++) {
    const angle = i * 2.399963 + .3, distance = burst.spread * (.45 + i * 37 % 97 / 130) * age;
    ctx.save(); ctx.globalAlpha = (1 - p) ** 1.3 * .9;
    ctx.translate(burst.point.x + Math.cos(angle) * distance, burst.point.y + Math.sin(angle) * distance + p * p * 24); ctx.rotate(angle + p * 3);
    ctx.fillStyle = i % 4 ? burst.color : '#fff3ca';
    if (i % 3) ctx.fillRect(-1, -1, 2 + i % 2, 2 + i % 2);
    else { ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(1, -1); ctx.lineTo(3, 0); ctx.lineTo(1, 1); ctx.lineTo(0, 3); ctx.lineTo(-1, 1); ctx.lineTo(-3, 0); ctx.lineTo(-1, -1); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  ctx.save(); ctx.globalAlpha = (1 - p) * .65; ctx.strokeStyle = burst.color; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(burst.point.x, burst.point.y, 7 + age * 18, 4 + age * 10, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
}

export const MotionCanvas = forwardRef<ClimbMotionApi, {
  root: RefObject<HTMLDivElement>; data: GameSnapshot; event?: ClimbEvent; reduced: boolean;
  onReady: (ready: boolean) => void; onImpact: (key: string) => void; onDone: (key: string) => void;
}>(function MotionCanvas(props, ref) {
  const canvas = useRef<HTMLCanvasElement>(null), latest = useRef(props); latest.current = props;
  const scene = useRef<Scene>(), bursts = useRef<Burst[]>([]), frame = useRef(0), draw = useRef<(time: number) => void>(() => {});
  const positions = useRef(new Map<string, Point>()), size = useRef({ width: 0, height: 0, dpr: 1 });
  const wake = useCallback(() => { if (!frame.current && !document.hidden) frame.current = requestAnimationFrame(time => draw.current(time)); }, []);
  const clear = useCallback(() => {
    cancelAnimationFrame(frame.current); frame.current = 0; scene.current = undefined; bursts.current = []; positions.current.clear();
    const el = canvas.current; el?.getContext('2d')?.clearRect(0, 0, el.width, el.height);
    if (el) { el.dataset.csMotion = 'idle'; el.dataset.csMoment = 'idle'; el.dataset.particles = '0'; }
  }, []);
  const point = useCallback((selector: string, floor = false): Point | undefined => {
    const el = canvas.current, owner = latest.current.root.current, node = owner?.querySelector<HTMLElement>(selector);
    if (!el || !node) return; const area = el.getBoundingClientRect(), box = node.getBoundingClientRect();
    if (!box.width || !box.height) return;
    return { x: box.left - area.left + box.width / 2, y: box.top - area.top + box.height / 2 + (floor ? box.height * .85 : 0) };
  }, []);
  const add = useCallback((at: Point, color: string, count: number, spread: number) => {
    if (latest.current.reduced || document.hidden) return;
    const now = performance.now(); bursts.current = bursts.current.filter(burst => now - burst.start < 750);
    const available = Math.max(0, 180 - bursts.current.reduce((total, burst) => total + burst.count, 0)); if (!available) return;
    bursts.current.push({ point: at, color, count: Math.min(count, available), spread, start: now });
    if (bursts.current.length > 12) bursts.current.shift(); wake();
  }, [wake]);
  const land = useCallback((index: number) => {
    const at = point(`[data-cs-die-index="${index}"]`, true); if (at) add(at, '#dcb87b', 8, 18);
  }, [add, point]);
  useImperativeHandle(ref, () => ({ land, clear }), [clear, land]);

  draw.current = now => {
    frame.current = 0; const el = canvas.current, ctx = el?.getContext('2d'); if (!el || !ctx) return;
    const { width, height, dpr } = size.current; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, width, height);
    if (latest.current.reduced || document.hidden) { clear(); return; }
    const active = scene.current;
    if (active) {
      const p = Math.min(1, Math.max(0, (now - active.start) / 1000)), flight = ease(Math.min(1, p / .5));
      el.dataset.csMotion = active.event.kind; el.dataset.csMoment = p < .5 ? 'flight' : 'impact';
      for (const path of active.paths) {
        const at = { x: path.from.x + (path.to.x - path.from.x) * flight + Math.sin(flight * Math.PI) * 3,
          y: path.from.y + (path.to.y - path.from.y) * flight - Math.sin(flight * Math.PI) * 11 };
        positions.current.set(`${active.event.playerID}:${path.column}`, at);
        if (active.event.kind === 'advance' && p < .5) {
          ctx.save(); ctx.strokeStyle = `rgba(245,204,135,${.5 * (1 - flight)})`; ctx.lineWidth = 3; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(path.from.x, path.from.y); ctx.lineTo(at.x, at.y); ctx.stroke(); ctx.restore();
          pawn(ctx, at, width < 768 ? 7 : 10, active.color, 1);
        } else if (active.event.kind === 'bust' && p < .65) {
          pawn(ctx, { x: path.from.x, y: path.from.y + ease(p) * 26 }, (width < 768 ? 7 : 10) * (1 - p * .35), active.color, 1 - p / .65);
        }
      }
      if (!active.impact && p >= (active.event.kind === 'advance' ? .5 : .18)) {
        active.impact = true; latest.current.onImpact(active.event.key);
        for (const path of active.paths) add(active.event.kind === 'bust' ? path.from : path.to,
          active.event.kind === 'bust' ? '#c7a580' : active.event.kind === 'bank' ? '#a6c598' : '#f4c67e', active.event.kind === 'bust' ? 14 : 24, active.event.kind === 'bust' ? 25 : 36);
        for (const column of active.event.claims) {
          const peak = point(`[data-cs-column="${column}"] .cs-summit`); if (peak) add(peak, '#f4c67e', 48, 60);
        }
      }
      if (p >= 1) { const key = active.event.key; scene.current = undefined; positions.current.clear(); el.dataset.csMotion = 'idle'; el.dataset.csMoment = 'idle'; latest.current.onDone(key); }
    }
    bursts.current = bursts.current.filter(burst => now - burst.start < 750);
    if (bursts.current.length) {
      const origin = el.getBoundingClientRect();
      const protectedNodes = latest.current.root.current?.querySelectorAll('.cs-route-board>header,.cs-route-board>footer,.cs-column>b,.cs-column>small,.cs-decision-copy,.cs-pairings button,.cs-risk-card,.cs-transition-summary,.cs-player-name,.cs-flag-count,[data-cs-die-index]');
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, width, height);
      for (const node of protectedNodes ?? []) { const box = node.getBoundingClientRect(); if (box.width && box.height) ctx.rect(box.left - origin.left - 2, box.top - origin.top - 2, box.width + 4, box.height + 4); }
      ctx.clip('evenodd'); for (const burst of bursts.current) sparks(ctx, burst, now); ctx.restore();
    }
    el.dataset.particles = String(bursts.current.reduce((count, burst) => count + burst.count, 0));
    if ((scene.current || bursts.current.length) && !document.hidden) wake();
  };
  useLayoutEffect(() => {
    const current = latest.current, event = current.event;
    if (!event) { scene.current = undefined; positions.current.clear(); wake(); return; }
    if (current.reduced || document.hidden) { clear(); current.onImpact(event.key); current.onDone(event.key); return; }
    const paths = Object.keys(event.from).flatMap(value => {
      const column = Number(value), fromStep = event.from[column], toStep = event.to[column];
      const from = positions.current.get(`${event.playerID}:${column}`) ?? point(`[data-cs-column="${column}"] [data-cs-step="${fromStep || 1}"]`, !fromStep);
      const to = point(`[data-cs-column="${column}"] [data-cs-step="${toStep || 1}"]`); return from && to ? [{ column, from, to }] : [];
    });
    scene.current = { event, paths, start: performance.now(), impact: false, color: playerColor(current.data.roomData.players[event.playerID]?.seatIndex ?? 0) }; wake();
  }, [props.event, props.reduced, point, clear, wake]);
  useEffect(() => {
    const el = canvas.current; if (!el?.getContext('2d')) return;
    latest.current.onReady(true);
    const resize = () => { const box = el.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); size.current = { width: box.width, height: box.height, dpr }; el.width = Math.round(box.width * dpr); el.height = Math.round(box.height * dpr); wake(); };
    const observer = new ResizeObserver(resize); observer.observe(el); resize();
    const visibility = () => { if (document.hidden) clear(); }; document.addEventListener('visibilitychange', visibility);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', visibility); clear(); };
  }, [clear, wake]);
  return <canvas ref={canvas} className="cs-motion-canvas" aria-hidden="true" data-testid="cantstop-motion" data-cs-motion="idle" data-cs-moment="idle" data-particles="0" />;
});
