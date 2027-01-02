import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Cell } from '../model/types';
import { Board } from './Board';

const { paint } = vi.hoisted(() => ({ paint: vi.fn<(props: { tile: Cell }) => void>() }));
vi.mock('./Artwork', async () => {
  const { createElement } = await import('react');
  return { TerrainDefs: () => null, hexPoints: () => '', HexGraphic: (props: { tile: Cell }) => { paint(props); return createElement('g'); } };
});
vi.mock('./effects/Particles', () => ({ Particles: () => null }));
vi.mock('./effects/ForestScene', () => ({ ForestScene: () => null }));
vi.mock('motion/react', async () => {
  const { createElement } = await import('react');
  return { useReducedMotion: () => false, motion: { g: ({ children }: { children: React.ReactNode }) => createElement('g', {}, children) } };
});

const cells = (): Cell[] => [
  { id: 'forest', q: 0, r: 0, habitats: ['forest'], wildlife: ['bear'], rotation: 0 },
  { id: 'river', q: 1, r: 0, habitats: ['river', 'wetland'], wildlife: ['salmon'], rotation: 0 },
];

describe('Cascadia cached map cells', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    paint.mockClear();
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it('skips unchanged authoritative cells and redraws the changed terrain', () => {
    const { rerender } = render(<Board board={cells()} readOnly />);
    expect(paint).toHaveBeenCalled(); paint.mockClear();
    rerender(<Board board={cells()} readOnly />);
    expect(paint).not.toHaveBeenCalled();
    const changed = cells(); changed[1].rotation = 1;
    rerender(<Board board={changed} readOnly />);
    expect([...new Set(paint.mock.calls.map(([props]) => props.tile.id))]).toEqual(['river']);
  });

  it('keeps a cached empty hex wired to the latest callback', () => {
    const first = vi.fn(), latest = vi.fn(), points = [{ q: 0, r: 1 }];
    const { rerender, getByRole } = render(<Board board={cells()} legalPoints={points} mode="tile" onSpace={first} />);
    const target = getByRole('button', { name: '放置地块 0,1' });
    rerender(<Board board={cells()} legalPoints={[{ q: 0, r: 1 }]} mode="tile" onSpace={latest} />);
    expect(getByRole('button', { name: '放置地块 0,1' })).toBe(target);
    fireEvent.keyDown(target, { key: 'Enter' });
    expect(first).not.toHaveBeenCalled(); expect(latest).toHaveBeenCalledWith({ q: 0, r: 1 });
  });

  it('keeps animal callbacks current and blocks a newly locked map', () => {
    const first = vi.fn(), latest = vi.fn();
    const { rerender, getByRole } = render(<Board board={cells()} mode="animal" activeAnimal="bear" onAnimal={first} />);
    const target = getByRole('button', { name: '安置棕熊 0,0' });
    rerender(<Board board={cells()} mode="animal" activeAnimal="bear" onAnimal={latest} />);
    fireEvent.click(target); expect(first).not.toHaveBeenCalled(); expect(latest).toHaveBeenCalledTimes(1);
    rerender(<Board board={cells()} mode="animal" activeAnimal="bear" onAnimal={latest} locked />);
    fireEvent.keyDown(target, { key: 'Enter' }); expect(latest).toHaveBeenCalledTimes(1);
  });
});
