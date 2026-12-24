import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TurnCountdown } from '.';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Azul authoritative turn countdown', () => {
  it('updates the server deadline and waits for the server when time expires', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-24T12:00:00Z'));
    const { rerender } = render(<TurnCountdown deadline="2026-12-24T12:00:30Z" />);
    expect(screen.getByRole('timer').textContent).toBe('30s');
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole('timer').textContent).toBe('29s');
    rerender(<TurnCountdown deadline="2026-12-24T12:01:01Z" />);
    expect(screen.getByRole('timer').textContent).toBe('60s');
    act(() => vi.advanceTimersByTime(61000));
    expect(screen.getByRole('timer').textContent).toBe('等待推进');
  });

  it('omits unavailable or invalid deadlines', () => {
    const { rerender } = render(<TurnCountdown />);
    expect(screen.queryByRole('timer')).toBeNull();
    rerender(<TurnCountdown deadline="invalid" />);
    expect(screen.queryByRole('timer')).toBeNull();
  });
});
