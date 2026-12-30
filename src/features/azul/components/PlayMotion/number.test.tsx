import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MotionNumber, PlayMotionContext } from '.';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
describe('Azul score presentation', () => {
  it('keeps public/replay numbers as direct text without an animation scope', () => {
    const { container } = render(<strong><MotionNumber value={12} /></strong>);
    expect(container.firstElementChild?.textContent).toBe('12');
    expect(container.firstElementChild?.children).toHaveLength(0);
  });
  it('eases only the confirmed value and resets immediately for a new round', () => {
    let next = 0;
    const frames = new Map<number, FrameRequestCallback>();
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { frames.set(++next, callback); return next; });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
    const frame = (at: number) => { const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach(callback => callback(at)); };
    const view = (value: number, roundKey = 'round-1') => <PlayMotionContext.Provider value={{ enabled: true, roundKey }}><strong data-testid="score"><MotionNumber value={value} signed /></strong></PlayMotionContext.Provider>;
    const { rerender } = render(view(0));
    rerender(view(9));
    act(() => frame(0));
    act(() => frame(350));
    expect(Number(screen.getByTestId('score').textContent)).toBeGreaterThan(0);
    expect(Number(screen.getByTestId('score').textContent)).toBeLessThan(9);
    act(() => frame(1300));
    expect(screen.getByTestId('score').textContent).toBe('+9');
    expect(screen.getByTestId('score').children).toHaveLength(0);
    rerender(view(0, 'round-2'));
    expect(screen.getByTestId('score').textContent).toBe('0');
  });
});
