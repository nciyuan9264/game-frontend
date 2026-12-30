import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useFinalEntrance } from './useFinalEntrance';

afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });
describe('Azul final entrance', () => {
  it('holds for two seconds after all scoring effects finish', () => {
    vi.useFakeTimers(); vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    const { result, rerender } = renderHook(({ ended, playing }) => useFinalEntrance(ended, true, playing), { initialProps: { ended: false, playing: false } });
    rerender({ ended: true, playing: true }); act(() => vi.advanceTimersByTime(10000));
    expect(result.current).toBe(false);
    rerender({ ended: true, playing: false }); act(() => vi.advanceTimersByTime(1999));
    expect(result.current).toBe(false);
    act(() => vi.advanceTimersByTime(1)); expect(result.current).toBe(true);
  });
  it('opens an initial final snapshot and reduced motion immediately', () => {
    const final = renderHook(() => useFinalEntrance(true, true, false));
    expect(final.result.current).toBe(true);
    const reduced = renderHook(({ ended }) => useFinalEntrance(ended, false, false), { initialProps: { ended: false } });
    reduced.rerender({ ended: true }); expect(reduced.result.current).toBe(true);
  });
});
