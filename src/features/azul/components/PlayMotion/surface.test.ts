import { afterEach, describe, expect, it, vi } from 'vitest';
import { prepareSurface, refreshGlyphs } from './surface';

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('Azul prepared canvas', () => {
  it('fills missing waiting-screen glyphs later and retains the same context and images', () => {
    vi.stubGlobal('CanvasRenderingContext2D', class {});
    const context = {} as CanvasRenderingContext2D;
    const canvasPrototype: { getContext: (id: '2d') => CanvasRenderingContext2D | null } = HTMLCanvasElement.prototype;
    const getContext = vi.spyOn(canvasPrototype, 'getContext').mockReturnValue(context);
    const root = document.createElement('div');
    const surface = prepareSurface(root)!;
    expect(surface.glyphs.get(0)?.image).toBeUndefined();
    root.innerHTML = [0, 1, 2, 3, 4].map(color => `<span class="az-tile-${color}"><svg viewBox="0 0 40 40"><path d="M0 0L40 40" /></svg></span>`).join('');
    refreshGlyphs(surface, root);
    const images = [...surface.glyphs.values()].map(glyph => glyph.image);
    expect(images.slice(0, 5).every(image => image instanceof HTMLImageElement)).toBe(true);
    root.replaceChildren();
    refreshGlyphs(surface, root);
    expect([...surface.glyphs.values()].map(glyph => glyph.image)).toEqual(images);
    expect(surface.ctx).toBe(context);
    expect(getContext).toHaveBeenCalledTimes(1);
    expect(surface.canvas.isConnected).toBe(false);
  });
});
