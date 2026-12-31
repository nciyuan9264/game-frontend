import { useEffect, useRef, type RefObject } from 'react';
import { scenePlaybackRate, WALL_ROW_INTERVAL, boardSelector, buildPlan, captureGeometry, type Anchor, type Point, type Scene } from './model';
import type { TakePhase } from './index';
import { prepareSurface, refreshGlyphs, type MotionSurface } from './surface';

const ease = (n: number) => n < .5 ? 4 * n * n * n : 1 - (-2 * n + 2) ** 3 / 2;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const mix = (a: number, b: number, n: number) => a + (b - a) * n;
const random = (seed: number) => { const n = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r); ctx.arcTo(x, y + height, x, y, r); ctx.arcTo(x, y, x + width, y, r); ctx.closePath();
}

export function PlayEffects({ scene, rootRef, enabled, waitingForArtwork = false, onDone, onScore, onTakeStage }: { scene?: Scene; rootRef: RefObject<HTMLDivElement>; enabled: boolean; waitingForArtwork?: boolean; onDone: (id: number) => void; onScore: (id: number, value: number) => void; onTakeStage: (id: number, phase: TakePhase) => void }) {
  const surface = useRef<MotionSurface>();
  useEffect(() => {
    if (!enabled || (surface.current && [0, 1, 2, 3, 4].every(color => surface.current?.glyphs.get(color)?.image))) return;
    const frame = requestAnimationFrame(() => {
      if (rootRef.current && !document.hidden) {
        surface.current ??= prepareSurface(rootRef.current);
        if (surface.current) refreshGlyphs(surface.current, rootRef.current);
      }
    });
    return () => cancelAnimationFrame(frame);
  });
  useEffect(() => {
    return () => { surface.current?.canvas.remove(); surface.current = undefined; };
  }, [enabled, rootRef]);
  useEffect(() => {
    if (!scene || !enabled || waitingForArtwork) return;
    let raf = 0, disposed = false, canvas: HTMLCanvasElement | undefined;
    let cleanGeometry: (() => void) | undefined;
    const hidden = new Set<HTMLElement>(), animations: Animation[] = [];
    const reveal = () => hidden.forEach(node => node.classList.remove('az-motion-arriving'));
    const stop = () => {
      disposed = true; cancelAnimationFrame(raf); cleanGeometry?.(); reveal(); animations.forEach(animation => animation.cancel()); canvas?.remove();
      if (surface.current) {
        const { ctx, canvas: prepared } = surface.current;
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, prepared.width, prepared.height);
      }
    };
    const finish = () => { if (disposed) return; stop(); onDone(scene.id); };
    const start = () => {
      const root = rootRef.current;
      if (!root || document.hidden) { finish(); return; }
      let modal = root.querySelector<HTMLDialogElement>('dialog[open]');
      const playerID = scene.boardPlayer ?? scene.action?.playerID;
      if (modal && (!playerID || !modal.querySelector(boardSelector(playerID)))) { finish(); return; }
      let coordinates = captureGeometry(root);
      const plan = buildPlan(scene, root, innerWidth < 768, coordinates);
      const playbackRate = scenePlaybackRate(scene);
      if (!plan.flights.length && !plan.sparks.length && !plan.labels.length) { finish(); return; }
      surface.current ??= prepareSurface(root);
      if (!surface.current) { finish(); return; }
      refreshGlyphs(surface.current, root);
      const { ctx, glyphs } = surface.current;
      canvas = surface.current.canvas;
      canvas.className = `az-play-motion-canvas ${modal ? 'az-motion-modal-canvas' : ''}`;
      delete canvas.dataset.painted; delete canvas.dataset.elapsed; delete canvas.dataset.takeStage;
      canvas.dataset.azulMotion = scene.kind; canvas.dataset.scene = String(scene.id); canvas.setAttribute('aria-hidden', 'true');
      (modal ?? document.body).append(canvas);
      let rect = canvas.getBoundingClientRect(); const dpr = Math.min(devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(rect.width * dpr)) canvas.width = Math.round(rect.width * dpr);
      if (canvas.height !== Math.round(rect.height * dpr)) canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const nodes = new Map<string, HTMLElement>();
      for (const flight of plan.flights) if (flight.to.selector && !flight.fade) {
        const node = [...root.querySelectorAll<HTMLElement>(flight.to.selector)].find(node => !modal || modal.contains(node));
        if (node) {
          nodes.set(flight.to.selector, node);
          if (!scene.pickDelay) { node.classList.add('az-motion-arriving'); hidden.add(node); }
        }
      }
      const landed = new Set<number>();
      const cache = new Map<Anchor, Point>();
      const point = (anchor: Anchor) => {
        const stored = cache.get(anchor); if (stored) return stored;
        const value = anchor.selector ? coordinates.get(anchor.selector) ?? anchor.fallback : anchor.fallback;
        cache.set(anchor, value); return value;
      };
      const begin = performance.now();
      const result = scene.kind === 'wall' && scene.boardPlayer ? scene.after.roomData.roundResults[scene.boardPlayer] : undefined;
      const scoreMoves = result ? [...result.moves].sort((a, b) => a.row - b.row) : [];
      let scoreBeat = -1;
      let stage: TakePhase | undefined;
      const landedAt = Math.max(0, ...plan.flights.map(flight => flight.delay + flight.duration));
      let geometryDirty = false;
      const invalidate = () => { geometryDirty = true; };
      const scroll = (event: Event) => {
        if (scene.kind !== 'round' && event.target instanceof Element && event.target.closest('.az-player-rail')) return;
        invalidate();
      };
      root.addEventListener('scroll', scroll, true);
      const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(invalidate);
      resize?.observe(root); resize?.observe(canvas);
      const releaseGeometry = () => { root.removeEventListener('scroll', scroll, true); resize?.disconnect(); };
      cleanGeometry = releaseGeometry;
      const paint = (now: number) => {
        if (disposed || !canvas) return;
        if (document.hidden || (modal && !modal.open)) { finish(); return; }
        const currentModal = root.querySelector<HTMLDialogElement>('dialog[open]');
        if (currentModal && currentModal !== modal) {
          if (!playerID || !currentModal.querySelector(boardSelector(playerID))) { finish(); return; }
          modal = currentModal; modal.append(canvas); canvas.classList.add('az-motion-modal-canvas');
          geometryDirty = true;
        }
        if (geometryDirty) { coordinates = captureGeometry(root); cache.clear(); rect = canvas.getBoundingClientRect(); geometryDirty = false; }
        const bounds = rect, t = (now - begin) * playbackRate;
        if (scene.kind === 'take') {
          const next: TakePhase = t < (scene.selectDelay ?? 0) ? 'preparing' : t < (scene.pickDelay ?? 0) ? 'selected' : t < landedAt ? 'placing' : 'landed';
          if (next !== stage) { stage = next; onTakeStage(scene.id, next); }
          canvas.dataset.takeStage = next;
        }
        if (result) {
          const floorAt = scoreMoves.length * WALL_ROW_INTERVAL + 100;
          const beat = t >= floorAt ? scoreMoves.length + 1 : scoreMoves.filter((_, index) => t >= 520 + index * WALL_ROW_INTERVAL).length;
          if (beat !== scoreBeat) {
            scoreBeat = beat;
            const value = beat > scoreMoves.length ? result.after : result.before + scoreMoves.slice(0, beat).reduce((sum, move) => sum + move.points, 0);
            onScore(scene.id, value);
          }
        }
        if (canvas.width !== Math.round(bounds.width * dpr) || canvas.height !== Math.round(bounds.height * dpr)) {
          rect = bounds; canvas.width = Math.round(bounds.width * dpr); canvas.height = Math.round(bounds.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        ctx.clearRect(0, 0, rect.width, rect.height);
        ctx.save(); ctx.translate(-bounds.left, -bounds.top);
        for (const trace of plan.traces) {
          const age = (t - trace.delay) / 800;
          if (age < 0 || age > 1) continue;
          const points = trace.anchors.map(point); if (points.length < 2) continue;
          const a = points[0], b = points.at(-1)!;
          ctx.save(); ctx.globalAlpha = clamp((1 - age) / .35); ctx.lineCap = 'round'; ctx.strokeStyle = '#edc58555'; ctx.lineWidth = 9;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mix(a.x, b.x, clamp(age / .24)), mix(a.y, b.y, clamp(age / .24))); ctx.stroke();
          ctx.strokeStyle = '#fff3bf'; ctx.lineWidth = 2; ctx.shadowColor = '#edc585'; ctx.shadowBlur = 10; ctx.stroke(); ctx.restore();
        }
        plan.flights.forEach((flight, index) => {
          const raw = (t - flight.delay) / flight.duration;
          if (raw < 0) return;
          const q = clamp(raw), p = ease(q), from = point(flight.from), to = point(flight.to);
          if (raw >= 1) {
            if (!landed.has(index)) {
              landed.add(index);
              const node = flight.to.selector && nodes.get(flight.to.selector);
              if (node) {
                node.classList.remove('az-motion-arriving'); hidden.delete(node);
                if (typeof node.animate === 'function') animations.push(node.animate([
                  { transform: 'scale(.91,.96)', filter: 'brightness(1.18)' },
                  { transform: 'scale(1.07,.97)', offset: .4 }, { transform: 'scale(1)' },
                ], { duration: 380 / playbackRate, easing: 'cubic-bezier(.2,.75,.3,1)' }));
              }
            }
            return;
          }
          const arriving = flight.to.selector && nodes.get(flight.to.selector);
          if (arriving) { arriving.classList.add('az-motion-arriving'); hidden.add(arriving); }
          const x = mix(from.x, to.x, p), y = mix(from.y, to.y, p) - Math.sin(Math.PI * q) * flight.arc;
          const size = mix(Math.max(18, Math.min(from.size, 42)), to.size, p) * (1 + Math.sin(Math.PI * q) * .1);
          ctx.save(); ctx.globalAlpha = flight.fade ? 1 - p : 1;
          ctx.translate(x, y); ctx.rotate(Math.sin(Math.PI * q) * (index % 2 ? .12 : -.12));
          const glyph = glyphs.get(flight.color)!;
          ctx.shadowColor = '#061b3d66'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 5;
          rounded(ctx, -size / 2, -size / 2, size, size, Math.max(3, size * .12)); ctx.fillStyle = glyph.face; ctx.fill();
          ctx.shadowColor = 'transparent'; ctx.lineWidth = 1; ctx.strokeStyle = '#fff3dca0'; ctx.stroke();
          if (glyph.image?.complete && glyph.image.naturalWidth) ctx.drawImage(glyph.image, -size * .46, -size * .46, size * .92, size * .92);
          if (flight.color === 5) { ctx.fillStyle = glyph.ink; ctx.font = `600 ${size * .65}px Georgia`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('1', 0, 1); }
          ctx.restore();
        });
        plan.sparks.forEach((spark, index) => {
          const age = (t - spark.delay) / 560; if (age < 0 || age > 1) return;
          const p = point(spark.anchor), fade = 1 - age;
          ctx.save(); ctx.fillStyle = spark.color; ctx.strokeStyle = spark.color;
          if (!spark.floor) { ctx.globalAlpha = fade * .6; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(p.x, p.y, 8 + age * 27, 5 + age * 16, 0, 0, Math.PI * 2); ctx.stroke(); }
          for (let i = 0; i < spark.count; i++) {
            const seed = scene.id * 103 + index * 37 + i;
            const angle = spark.floor ? -Math.PI + random(seed) * Math.PI : random(seed) * Math.PI * 2;
            const travel = (20 + random(seed + 10) * 42) * (1 - (1 - age) ** 2);
            const x = p.x + Math.cos(angle) * travel, y = p.y + Math.sin(angle) * travel + age * age * 22;
            const r = 1.5 + random(seed + 20) * 2.2;
            ctx.globalAlpha = fade * (.5 + random(seed + 30) * .5); ctx.fillStyle = i % 4 ? spark.color : '#fff3dc';
            ctx.beginPath();
            if (i % 4 === 0 && !spark.floor) { ctx.moveTo(x, y - r * 1.6); ctx.lineTo(x + r * .5, y - r * .5); ctx.lineTo(x + r * 1.6, y); ctx.lineTo(x + r * .5, y + r * .5); ctx.lineTo(x, y + r * 1.6); ctx.lineTo(x - r * .5, y + r * .5); ctx.lineTo(x - r * 1.6, y); ctx.lineTo(x - r * .5, y - r * .5); ctx.closePath(); }
            else ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        });
        for (const label of plan.labels) {
          const lifetime = scene.kind === 'take' ? Math.max(1, Math.min(750, plan.duration - label.delay)) : 750;
          const age = (t - label.delay) / lifetime; if (age < 0 || age > 1) continue;
          const p = point(label.anchor), numeric = /^[+−-]\d/.test(label.text);
          ctx.save(); ctx.globalAlpha = clamp(age / .12) * clamp((1 - age) / .22);
          ctx.font = `600 ${numeric ? 27 : 14}px "Noto Sans SC Variable", "PingFang SC", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          const width = ctx.measureText(label.text).width + 22, height = numeric ? 39 : 31;
          const x = Math.max(bounds.left + width / 2 + 8, Math.min(bounds.right - width / 2 - 8, p.x));
          const y = Math.max(bounds.top + height / 2 + 12, p.y - 26 - age * 14);
          ctx.fillStyle = '#163965f2'; ctx.strokeStyle = label.danger ? '#e2af78' : '#edc585'; ctx.lineWidth = 1;
          rounded(ctx, x - width / 2, y - height / 2, width, height, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = label.danger ? '#ffe1b7' : '#fadd9e'; ctx.fillText(label.text, x, y); ctx.restore();
        }
        ctx.restore(); canvas.dataset.elapsed = String(Math.round(t)); canvas.dataset.painted = 'true';
        if (t >= plan.duration) finish(); else raf = requestAnimationFrame(paint);
      };
      raf = requestAnimationFrame(paint);
    };
    // React's existing opponent sheet and score cards finish mounting first.
    raf = requestAnimationFrame(() => { raf = requestAnimationFrame(start); });
    const cancel = () => finish();
    document.addEventListener('visibilitychange', cancel); window.addEventListener('resize', cancel);
    return () => { stop(); document.removeEventListener('visibilitychange', cancel); window.removeEventListener('resize', cancel); };
  }, [scene, enabled, waitingForArtwork, rootRef, onDone, onScore, onTakeStage]);
  return null;
}
