import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ArtworkTransition } from '.';

let frames: Map<number, FrameRequestCallback>, next: number;
const animate = vi.fn();
const originalAnimate = Object.getOwnPropertyDescriptor(Element.prototype, 'animate');
beforeEach(() => {
  frames = new Map(); next = 0; animate.mockReset();
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { frames.set(++next, callback); return next; });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
  Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: animate });
});
afterEach(() => {
  cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals();
  if (originalAnimate) Object.defineProperty(Element.prototype, 'animate', originalAnimate);
  else Reflect.deleteProperty(Element.prototype, 'animate');
});
const paint = () => act(() => { const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach(callback => callback(0)); });
const artwork = (playerID: string, enabled = true) => <ArtworkTransition playerID={playerID} enabled={enabled}>
  <section className="az-player-board" data-azul-board-player={playerID}><div className="az-board-labels">{playerID}</div><button className="az-pattern-row" data-azul-pattern-row="0">花纹行</button></section>
</ArtworkTransition>;

describe('Azul artwork slides', () => {
  it('coalesces a temporary next player that returns to the confirmed actor before paint', () => {
    const { container, rerender } = render(artwork('me'));
    rerender(artwork('other')); rerender(artwork('me')); paint();
    expect(animate).not.toHaveBeenCalled();
    expect(container.querySelector('[data-azul-artwork-exit]')).toBeNull();
  });

  it('slides the actual previous artwork left and new contents right inside a stable board', () => {
    const cancel = vi.fn(); animate.mockReturnValue({ finished: new Promise(() => {}), cancel });
    const { container, rerender, unmount } = render(artwork('me'));
    const board = container.querySelector('.az-player-board')!;
    vi.spyOn(board, 'getBoundingClientRect').mockReturnValue({ width: 300, height: 200 } as DOMRect);
    rerender(artwork('other')); paint();
    expect(container.querySelector('.az-player-board')).toBe(board);
    const outgoing = container.querySelector<HTMLElement>('[data-azul-artwork-exit]')!;
    expect(outgoing.textContent).toBe('me花纹行');
    expect(outgoing.querySelector('[data-azul-pattern-row]')).toBeNull();
    expect(outgoing.querySelector('.az-pattern-row')).toBeNull();
    expect(outgoing.getAttribute('aria-hidden')).toBe('true');
    expect(animate.mock.calls[0][0]).toEqual([{ transform: 'translateX(300px)' }, { transform: 'translateX(0)' }]);
    expect(animate.mock.calls.at(-1)![0]).toEqual([{ transform: 'translateX(0)' }, { transform: 'translateX(-300px)' }]);
    expect(animate.mock.calls.every(call => call[0].every((frame: Keyframe) => frame.opacity == null && frame.filter == null))).toBe(true);
    unmount(); expect(cancel).toHaveBeenCalledTimes(3);
  });

  it('shows reduced motion immediately without an outgoing copy', () => {
    const { container, rerender } = render(artwork('me', false));
    rerender(artwork('other', false)); paint();
    expect(container.querySelector('.az-player-board')!.textContent).toBe('other花纹行');
    expect(animate).not.toHaveBeenCalled();
  });
});
