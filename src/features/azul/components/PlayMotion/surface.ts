export interface Glyph { face: string; ink: string; image?: HTMLImageElement }
export interface MotionSurface { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; glyphs: Map<number, Glyph> }

/** Fill textures that were unavailable on the initial waiting screen. */
export function refreshGlyphs(surface: MotionSurface, root: HTMLElement) {
  for (let color = 0; color < 6; color++) {
    const previous = surface.glyphs.get(color);
    if (previous?.image || (color === 5 && previous)) continue;
    const node = root.querySelector<HTMLElement>(color === 5 ? '.az-tile-first' : `.az-tile-${color}:not(.az-tile-blank)`);
    const style = node && getComputedStyle(node);
    const glyph: Glyph = { face: style?.backgroundColor ?? '#edc585', ink: style?.color ?? '#102e5b' };
    const svg = node?.querySelector('svg');
    if (svg) {
      const copy = svg.cloneNode(true) as SVGSVGElement;
      copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); copy.setAttribute('width', '40'); copy.setAttribute('height', '40'); copy.style.color = glyph.ink;
      const image = new Image(); image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`; glyph.image = image;
    }
    surface.glyphs.set(color, glyph);
  }
}

/** Kept detached between scenes: preparation does not start a render loop. */
export function prepareSurface(root: HTMLElement): MotionSurface | undefined {
  if (typeof CanvasRenderingContext2D === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.className = 'az-play-motion-canvas'; canvas.setAttribute('aria-hidden', 'true');
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const surface: MotionSurface = { canvas, ctx, glyphs: new Map() };
  refreshGlyphs(surface, root);
  return surface;
}
