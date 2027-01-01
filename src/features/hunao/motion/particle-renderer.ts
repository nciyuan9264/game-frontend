export type EffectKind = 'select' | 'dust' | 'rocket' | 'power' | 'score' | 'finish';
export interface Burst { element: HTMLElement; kind: EffectKind; color?: string; count?: number }
export interface Trail extends Burst { duration: number; path: { anchor: HTMLElement; points: { x: number; y: number }[] } }
export type Command = { type: 'burst'; value: Burst } | { type: 'trail'; value: Trail } | { type: 'prepare'; value: HTMLElement } | { type: 'clear' };
interface Particle {
  x: number; y: number; vx: number; vy: number; life: number; age: number;
  size: number; angle: number; spin: number; color: string; kind: EffectKind;
  shape: 'dot' | 'star' | 'ribbon' | 'ring'; owner: HTMLElement;
}
export function createParticleRenderer(canvas: HTMLCanvasElement, reduced: boolean) {
  const ctx = canvas.getContext('2d'); if (!ctx) return;
  let particles: Particle[] = [], trails: (Trail & { started: number; last: number; owner: HTMLElement })[] = [];
  let raf = 0, geometryRaf = 0, last = 0, width = 0, height = 0, seed = 0x71e7345;
  let origin = canvas.getBoundingClientRect();
  const rects = new WeakMap<HTMLElement, DOMRect>(), tracked = new Set<HTMLElement>();
  const random = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
  const palette = ['#e8795e', '#86a33d', '#b399d5', '#edbb47', '#dce875', '#498c8c'];
  const sprites = new Map<string, HTMLCanvasElement>();
  const sprite = (color: string, shape: 'dot' | 'star') => {
    const key = color + shape, cached = sprites.get(key); if (cached) return cached;
    const image = document.createElement('canvas'); image.width = image.height = 32;
    const paint = image.getContext('2d')!; paint.translate(16, 16); paint.fillStyle = color; paint.beginPath();
    if (shape === 'dot') paint.arc(0, 0, 8, 0, Math.PI * 2);
    else { for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, r = j % 2 ? 2.4 : 12; paint.lineTo(Math.cos(a) * r, Math.sin(a) * r); } paint.closePath(); }
    paint.fill(); sprites.set(key, image); return image;
  };
  // Prepare textures now; the renderer remains idle until an actual effect arrives.
  for (const color of [...palette, '#f9c646', '#f0834e', '#fff0a1', '#d9a623', '#9cae71', '#b9c95d', '#b792b9', '#e8a486', '#a7bd48']) for (const shape of ['dot', 'star'] as const) sprite(color, shape);
  const refresh = () => {
    geometryRaf = 0; origin = canvas.getBoundingClientRect(); width = origin.width; height = origin.height;
    const dpr = Math.min(devicePixelRatio || 1, width < 768 ? 1.5 : 2), w = Math.round(width * dpr), h = Math.round(height * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const node of tracked) { if (node.isConnected) rects.set(node, node.getBoundingClientRect()); else { tracked.delete(node); observer.unobserve(node); } }
  };
  const scheduleRefresh = () => { if (!geometryRaf) geometryRaf = requestAnimationFrame(refresh); };
  const observer = new ResizeObserver(scheduleRefresh);
  const track = (node: HTMLElement) => { if (!tracked.has(node)) { tracked.add(node); rects.set(node, node.getBoundingClientRect()); observer.observe(node); } };
  const ownerOf = (element: HTMLElement) => { const owner = element.closest<HTMLElement>('[data-game-board-area], [data-game-final-result]') ?? canvas.parentElement!; track(owner); return owner; };
  const prepare = (element: HTMLElement) => { if (element.isConnected) { track(element); ownerOf(element); } };
  const clear = () => {
    cancelAnimationFrame(raf); raf = 0; last = 0; particles = []; trails = [];
    ctx.clearRect(0, 0, width, height); canvas.dataset.active = 'false'; canvas.dataset.particles = '0';
  };
  const start = () => { if (!raf && !document.hidden && !reduced) { canvas.dataset.active = 'true'; raf = requestAnimationFrame(draw); } };
  const spawn = ({ element, kind, color, count }: Burst, point?: { x: number; y: number }, existingOwner?: HTMLElement) => {
    if (reduced || document.hidden || !element.isConnected) return;
    const owner = existingOwner ?? ownerOf(element);
    // Direct feedback records one origin; trail frames never query DOM geometry.
    const rect = point ? undefined : element.getBoundingClientRect();
    const x = point?.x ?? rect!.x + rect!.width / 2 - origin.x, y = point?.y ?? rect!.y + rect!.height / 2 - origin.y;
    const limit = width < 768 ? 150 : 300, celebration = kind === 'finish', moving = kind === 'dust' || kind === 'rocket';
    if (kind === 'select') particles = particles.filter(p => p.kind !== 'select');
    const total = Math.min(count ?? (celebration ? 80 : moving ? 4 : 22), limit);
    for (let i = 0; i < total; i++) {
      const angle = celebration ? -Math.PI * (.15 + random() * .7) : random() * Math.PI * 2;
      const force = celebration ? 150 + random() * 260 : moving ? 15 + random() * 50 : 45 + random() * 90;
      particles.push({ x, y: y + (moving ? 8 : 0), vx: Math.cos(angle) * force, vy: Math.sin(angle) * force - (moving ? 16 : 0),
        life: celebration ? 1500 + random() * 600 : moving ? 260 + random() * 240 : 580 + random() * 420,
        age: 0, size: celebration ? 3 + random() * 4 : moving ? 1.5 + random() * 2 : 3 + random() * 2,
        angle: random() * Math.PI * 2, spin: (random() - .5) * 12, kind,
        color: color ?? (kind === 'rocket' ? ['#f9c646', '#f0834e', '#fff0a1'][i % 3] : kind === 'score' ? '#d9a623' : kind === 'dust' ? '#9cae71' : palette[i % palette.length]),
        shape: celebration ? i % 6 === 0 ? 'star' : 'ribbon' : moving ? 'dot' : i % 4 === 0 ? 'star' : 'dot', owner });
    }
    if (!moving) particles.push({ x, y, vx: 0, vy: 0, age: 0, life: 600, size: 5, angle: 0, spin: 0, color: color ?? '#a5bc49', kind, shape: 'ring', owner });
    if (particles.length > limit) particles.splice(0, particles.length - limit);
    canvas.dataset.kind = kind; canvas.dataset.particles = String(particles.length); start();
  };
  function draw(now: number) {
    raf = 0;
    const dt = Math.min(34, last ? now - last : 16); last = now; ctx!.clearRect(0, 0, width, height);
    trails = trails.filter(t => t.element.isConnected && now - t.started < t.duration);
    for (const trail of trails) if (now - trail.last > 36) {
      trail.last = now;
      const points = trail.path.points, progress = Math.max(0, Math.min(1, (now - trail.started) / trail.duration)) * (points.length - 1), index = Math.floor(progress), from = points[index], to = points[Math.min(index + 1, points.length - 1)], t = progress - index;
      const anchor = rects.get(trail.path.anchor)!;
      spawn({ ...trail, count: trail.kind === 'rocket' ? 4 : 2 }, { x: anchor.x - origin.x + from.x + (to.x - from.x) * t, y: anchor.y - origin.y + from.y + (to.y - from.y) * t }, trail.owner);
    }
    const groups = new Map<HTMLElement, Particle[]>();
    let remaining = 0;
    for (const p of particles) if (p.age < p.life && p.owner.isConnected) { particles[remaining++] = p; const group = groups.get(p.owner); if (group) group.push(p); else groups.set(p.owner, [p]); }
    particles.length = remaining;
    for (const [owner, group] of groups) {
      const clip = rects.get(owner)!; ctx!.save(); ctx!.beginPath(); ctx!.rect(clip.x - origin.x, clip.y - origin.y, clip.width, clip.height); ctx!.clip();
      for (const p of group) {
        p.age += dt; const t = p.age / p.life, step = dt / 1000;
        p.vx *= Math.pow(p.kind === 'dust' || p.kind === 'rocket' ? .97 : .99, dt / 16);
        p.vy += (p.kind === 'finish' ? 245 : p.kind === 'dust' || p.kind === 'rocket' ? -20 : 140) * step;
        p.x += p.vx * step; p.y += p.vy * step; p.angle += p.spin * step;
        ctx!.save(); ctx!.translate(p.x, p.y); ctx!.rotate(p.angle); ctx!.globalAlpha = Math.max(0, Math.min(1, (1 - t) * 2.6)); ctx!.fillStyle = p.color; ctx!.strokeStyle = p.color;
        if (p.shape === 'ring') { ctx!.lineWidth = 2.5 * (1 - t); ctx!.beginPath(); ctx!.arc(0, 0, 8 + t * 35, 0, Math.PI * 2); ctx!.stroke(); }
        else if (p.shape === 'ribbon') { ctx!.scale(1, Math.cos(p.age / 85) * .65 + .35); ctx!.fillRect(-p.size / 2, -p.size, p.size, p.size * 2); }
        else { const scale = p.shape === 'dot' ? 1 - t * .6 : 1, size = p.size * scale; ctx!.drawImage(sprite(p.color, p.shape), -size * 2, -size * 2, size * 4, size * 4); }
        ctx!.restore();
      }
      ctx!.restore();
    }
    if (canvas!.dataset.particles !== String(particles.length)) canvas!.dataset.particles = String(particles.length);
    if (particles.length || trails.length) { if (!raf) raf = requestAnimationFrame(draw); }
    else { last = 0; canvas!.dataset.active = 'false'; }
  }
  const dispatch = (command: Command) => {
    if (command.type === 'clear') clear();
    else if (command.type === 'prepare') prepare(command.value);
    else if (command.type === 'burst') spawn(command.value);
    else if (!reduced && !document.hidden && command.value.path.points.length) { prepare(command.value.path.anchor); trails = trails.filter(t => t.element !== command.value.element); trails.push({ ...command.value, owner: ownerOf(command.value.element), started: performance.now(), last: 0 }); start(); }
  };
  const visibility = () => { if (document.hidden) clear(); else scheduleRefresh(); };
  observer.observe(canvas); refresh();
  window.addEventListener('resize', scheduleRefresh); document.addEventListener('scroll', scheduleRefresh, true); document.addEventListener('visibilitychange', visibility);
  return { dispatch, dispose: () => { clear(); cancelAnimationFrame(geometryRaf); observer.disconnect(); window.removeEventListener('resize', scheduleRefresh); document.removeEventListener('scroll', scheduleRefresh, true); document.removeEventListener('visibilitychange', visibility); } };
}
