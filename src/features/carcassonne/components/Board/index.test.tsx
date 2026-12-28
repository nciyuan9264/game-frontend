import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fixtures from '@/features/dev-preview/game-ui-fixtures.json';
import { Board } from './index';

const view = fixtures.carcassonne.view.carcassonne;
const move = view.roomData.legalMoves[0];
const option = { ...move, type: view.roomData.currentTile };
const originalHitTest = Object.getOwnPropertyDescriptor(document, 'elementFromPoint');
const hitTest = vi.fn();

beforeEach(() => {
  const bounds = HTMLElement.prototype.getBoundingClientRect;
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('cc-map-viewport')
      ? new DOMRect(0, 0, 360, 300)
      : bounds.call(this);
  });
  class Pointer extends MouseEvent {
    pointerId: number;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init); this.pointerId = init.pointerId ?? 1;
    }
  }
  vi.stubGlobal('PointerEvent', Pointer);
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  Object.defineProperty(document, 'elementFromPoint', { configurable: true, value: hitTest });
  for (const method of ['setPointerCapture', 'releasePointerCapture', 'hasPointerCapture']) {
    Object.defineProperty(SVGElement.prototype, method, { configurable: true, value: vi.fn(() => true) });
  }
  hitTest.mockReset();
});
afterEach(() => {
  cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks();
  if (originalHitTest) Object.defineProperty(document, 'elementFromPoint', originalHitTest);
  else Reflect.deleteProperty(document, 'elementFromPoint');
  for (const method of ['setPointerCapture', 'releasePointerCapture', 'hasPointerCapture']) Reflect.deleteProperty(SVGElement.prototype, method);
});

function board(minTileSize = 0) {
  const onPick = vi.fn();
  render(<Board tiles={view.roomData.board} claims={view.roomData.claims} order={view.roomData.playerOrder} options={[option]} onPick={onPick} minTileSize={minTileSize} />);
  const map = screen.getByRole('img', { name: '地图地块和可放置位置' });
  const candidate = screen.getByRole('button', { name: '地图候选 A' });
  hitTest.mockReturnValue(candidate);
  return { map, candidate, onPick };
}

describe('Carcassonne map activation', () => {
  it('allows a mobile pinch below placement size without choosing a tile', () => {
    const { map, onPick } = board(48);
    fireEvent.pointerDown(map, { pointerId: 1, clientX: 20, clientY: 20 });
    fireEvent.pointerDown(map, { pointerId: 2, clientX: 220, clientY: 20 });
    fireEvent.pointerMove(map, { pointerId: 2, clientX: 30, clientY: 20 });
    fireEvent.pointerUp(map, { pointerId: 2, clientX: 30, clientY: 20 });
    fireEvent.pointerUp(map, { pointerId: 1, clientX: 20, clientY: 20 });
    const scale = Number(map.querySelector(':scope > g')!.getAttribute('transform')!.match(/scale\(([^)]+)\)/)![1]);
    expect(scale).toBeCloseTo(.1); expect(scale).toBeLessThan(48 / 72); expect(onPick).not.toHaveBeenCalled();
  });
  it('selects once on pointer release and ignores the following pointer click', () => {
    const { map, candidate, onPick } = board();
    fireEvent.pointerDown(map, { pointerId: 1, clientX: 20, clientY: 20 });
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.pointerUp(map, { pointerId: 1, clientX: 20, clientY: 20 });
    fireEvent.click(candidate, { detail: 1 });
    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onPick).toHaveBeenCalledWith(option);
  });
  it('keeps a drag from selecting the candidate at release', () => {
    const { map, candidate, onPick } = board();
    fireEvent.pointerDown(map, { pointerId: 1, clientX: 20, clientY: 20 });
    fireEvent.pointerMove(map, { pointerId: 1, clientX: 50, clientY: 20 });
    fireEvent.pointerUp(map, { pointerId: 1, clientX: 50, clientY: 20 });
    fireEvent.click(candidate, { detail: 1 });
    expect(onPick).not.toHaveBeenCalled();
  });
  it('does not select during a two-pointer gesture and accepts the next tap', () => {
    const { map, onPick } = board();
    fireEvent.pointerDown(map, { pointerId: 1, clientX: 20, clientY: 20 });
    fireEvent.pointerDown(map, { pointerId: 2, clientX: 40, clientY: 20 });
    fireEvent.pointerUp(map, { pointerId: 1, clientX: 20, clientY: 20 });
    fireEvent.pointerUp(map, { pointerId: 2, clientX: 40, clientY: 20 });
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.pointerDown(map, { pointerId: 3, clientX: 20, clientY: 20 });
    fireEvent.pointerUp(map, { pointerId: 3, clientX: 20, clientY: 20 });
    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onPick).toHaveBeenCalledWith(option);
  });
  it('supports assistive clicks, Enter and Space without a pointer gesture', () => {
    const { candidate, onPick } = board();
    fireEvent.click(candidate, { detail: 0 });
    fireEvent.keyDown(candidate, { key: 'Enter' });
    fireEvent.keyDown(candidate, { key: ' ' });
    expect(onPick).toHaveBeenCalledTimes(3);
    expect(onPick).toHaveBeenLastCalledWith(option);
  });
});
