import { Component, createRef, type ReactNode } from 'react';
import type { TakePhase } from '../PlayMotion';

interface Props { playerID: string; enabled: boolean; takePhase?: TakePhase; children: ReactNode; onPresented?: (playerID?: string) => void }

// Freeze this board's geometry, typography and ceramic/SVG appearance without
// copying hundreds of unrelated computed properties onto every descendant.
const snapshotProperties = [
  'display', 'box-sizing', 'position', 'top', 'right', 'bottom', 'left', 'width', 'height',
  'min-width', 'min-height', 'max-width', 'max-height', 'margin', 'padding', 'border', 'border-radius',
  'background', 'box-shadow', 'outline', 'outline-offset', 'opacity', 'visibility', 'overflow', 'color', 'color-scheme',
  'font', 'font-variant-numeric', 'line-height', 'text-align', 'white-space', 'letter-spacing',
  'flex', 'flex-flow', 'align-items', 'align-content', 'align-self', 'justify-content', 'justify-items', 'justify-self',
  'order', 'gap', 'grid-template-columns', 'grid-template-rows', 'grid-column', 'grid-row', 'aspect-ratio',
  'transform', 'transform-origin', 'vertical-align', 'fill', 'stroke', 'stroke-width', 'stroke-linecap',
  'stroke-linejoin', 'stroke-dasharray', 'fill-rule', 'clip-rule', 'vector-effect', 'paint-order',
];

/** A visual snapshot has no live selectors, controls or motion anchors. */
function copyArtwork(board: HTMLElement) {
  const copy = board.cloneNode(true) as HTMLElement;
  const originals = [board, ...board.querySelectorAll<HTMLElement | SVGElement>('*')];
  const copies = [copy, ...copy.querySelectorAll<HTMLElement | SVGElement>('*')];
  originals.forEach((original, index) => {
    const target = copies[index], style = getComputedStyle(original);
    target.style.cssText += ';' + snapshotProperties.map(property => `${property}:${style.getPropertyValue(property)}`).join(';');
    for (const attribute of [...target.attributes]) {
      if (attribute.name === 'class' || attribute.name === 'id' || attribute.name.startsWith('data-')) target.removeAttribute(attribute.name);
    }
    target.style.animation = 'none'; target.style.transition = 'none';
  });
  copy.setAttribute('aria-hidden', 'true'); copy.inert = true;
  return copy;
}

/** Keep the paper and live board mounted; slide only their artwork contents. */
export class ArtworkTransition extends Component<Props, Record<string, never>, HTMLElement | null> {
  private root = createRef<HTMLDivElement>();
  private paintedPlayer = this.props.playerID;
  private snapshot?: HTMLElement;
  private outgoing?: HTMLElement;
  private frame = 0;
  private generation = 0;
  private animations: Animation[] = [];

  componentDidMount() { this.props.onPresented?.(this.props.playerID); }

  getSnapshotBeforeUpdate(previous: Props) {
    const board = this.root.current?.querySelector<HTMLElement>('.az-player-board');
    if (!this.props.enabled || previous.playerID === this.props.playerID || previous.playerID !== this.paintedPlayer || !board || document.hidden) return null;
    this.stop();
    return copyArtwork(board);
  }

  componentDidUpdate(previous: Props, _state: Record<string, never>, snapshot: HTMLElement | null) {
    if (previous.playerID === this.props.playerID && previous.enabled === this.props.enabled) return;
    this.stop();
    if (snapshot) this.snapshot = snapshot;
    if (!this.props.enabled || document.hidden || typeof this.root.current?.querySelector<HTMLElement>('.az-player-board')?.animate !== 'function') { this.paintedPlayer = this.props.playerID; this.snapshot = undefined; this.props.onPresented?.(this.props.playerID); return; }
    if (this.paintedPlayer === this.props.playerID) { this.snapshot = undefined; this.props.onPresented?.(this.props.playerID); return; }
    // React mounts a confirmed flight in the same commit as a turn update.
    // Coalesce those temporary player changes before the browser paints them.
    this.frame = requestAnimationFrame(() => {
      const root = this.root.current, board = root?.querySelector<HTMLElement>('.az-player-board');
      const outgoing = this.snapshot;
      this.paintedPlayer = this.props.playerID; this.snapshot = undefined;
      if (!root || !board || !outgoing || document.hidden || typeof board.animate !== 'function') { this.props.onPresented?.(this.props.playerID); return; }
      this.props.onPresented?.();
      const style = getComputedStyle(board), rect = board.getBoundingClientRect();
      const contents = [...board.children] as HTMLElement[];
      Object.assign(outgoing.style, {
        position: 'absolute', left: -parseFloat(style.borderLeftWidth) + 'px', top: -parseFloat(style.borderTopWidth) + 'px',
        width: rect.width + 'px', height: rect.height + 'px', margin: '0', zIndex: '1', pointerEvents: 'none',
        background: 'none', borderColor: 'transparent', boxShadow: 'none', opacity: '1', filter: 'none',
      });
      outgoing.dataset.azulArtworkExit = 'true';
      board.append(outgoing); this.outgoing = outgoing;
      const timing = { duration: 600, easing: 'cubic-bezier(.2,.75,.3,1)' };
      this.animations = contents.map(node => node.animate([
        { transform: `translateX(${rect.width}px)` }, { transform: 'translateX(0)' },
      ], timing));
      this.animations.push(outgoing.animate([
        { transform: 'translateX(0)' }, { transform: `translateX(${-rect.width}px)` },
      ], timing));
      root.dataset.azulArtworkTransition = 'running';
      const generation = this.generation;
      void Promise.all(this.animations.map(animation => animation.finished)).then(() => {
        if (generation === this.generation) { this.stop(); this.props.onPresented?.(this.paintedPlayer); }
      }, () => {});
    });
  }

  componentWillUnmount() { this.stop(); }

  private stop() {
    this.generation++; cancelAnimationFrame(this.frame);
    this.animations.forEach(animation => animation.cancel()); this.animations = [];
    this.outgoing?.remove(); this.outgoing = undefined;
    if (this.root.current) delete this.root.current.dataset.azulArtworkTransition;
  }

  render() {
    return <div ref={this.root} className="az-personal-board" data-azul-viewed-player={this.props.playerID}
      data-azul-take-stage={this.props.takePhase}>{this.props.children}</div>;
  }
}
