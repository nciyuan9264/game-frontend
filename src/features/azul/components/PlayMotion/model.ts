import type { AzulAction, AzulWallMove } from '@/api/generated/game-platform';
import type { GameSnapshot } from '../../model/session';
import type { Board } from '../../model/types';

export const PLAYBACK_RATE = .7;
export const WALL_PLAYBACK_RATE = .55;
export const WALL_ROW_INTERVAL = 900;
export const AI_SELECT_WAIT = 1000;
export const AI_PICK_HOLD = 2000;
export const TURN_LANDING_HOLD = 1000;
export const scenePlaybackRate = (scene: Scene) => scene.kind === 'take' ? PLAYBACK_RATE : WALL_PLAYBACK_RATE;

export interface Point { x: number; y: number; size: number }
export interface Anchor { selector?: string; fallback: Point }
export interface Flight { from: Anchor; to: Anchor; color: number; delay: number; duration: number; arc: number; fade?: boolean }
export interface Spark { anchor: Anchor; delay: number; color: string; count: number; floor?: boolean }
export interface Trace { anchors: Anchor[]; delay: number }
export interface Label { anchor: Anchor; delay: number; text: string; danger?: boolean }
export interface Plan { flights: Flight[]; sparks: Spark[]; traces: Trace[]; labels: Label[]; duration: number }
export interface Scene {
  id: number;
  kind: 'take' | 'round' | 'wall';
  before: GameSnapshot;
  after: GameSnapshot;
  action?: AzulAction;
  boardPlayer?: string;
  origin?: Point;
  geometry: Map<string, Point>;
  pickDelay?: number;
  selectDelay?: number;
  landingHold?: number;
  roundEnding?: boolean;
  visualBoard?: Board;
}

// A visual pre-wall frame using only a previously public board and the confirmed
// placement counts. It neither decides legality nor calculates a score.
export function beforeWallBoard(board: Board, action: AzulAction): Board {
  const lines = board.lines.map(line => ({ ...line }));
  if (action.row >= 0 && action.placed > 0) lines[action.row] = { color: action.color, count: lines[action.row].count + action.placed };
  return { ...board, lines, wall: board.wall.map(row => [...row]), floor: [...board.floor, ...(action.first ? [5] : []), ...Array<number>(action.overflow).fill(action.color)].slice(0, 7) };
}

const escapeID = (id: string) => typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(id) : id.replace(/["\\]/g, '\\$&');
export const boardSelector = (id: string) => `[data-azul-board-player="${escapeID(id)}"]`;
export const patternSelector = (id: string, row: number, slot: number) => `${boardSelector(id)} [data-azul-pattern-row="${row}"] > span > .az-tile:nth-child(${slot + 1})`;
export const wallSelector = (id: string, row: number, col: number) => `${boardSelector(id)} [data-azul-wall-cell="${row}-${col}"] .az-tile`;
export const floorSelector = (id: string, slot: number) => `${boardSelector(id)} .az-floor > span:nth-child(${slot + 1}) .az-tile`;
export const scoreSelector = (id: string) => `[data-azul-score-player="${escapeID(id)}"]`;

function pointReader(root: HTMLElement) {
  const rectangles = new Map<Element, DOMRect>();
  const clipping = new Map<Element, boolean>();
  const modal = root.querySelector<HTMLDialogElement>('dialog[open]');
  const rectangle = (node: Element) => {
    let rect = rectangles.get(node);
    if (!rect) { rect = node.getBoundingClientRect(); rectangles.set(node, rect); }
    return rect;
  };
  return (selector: string): Point | undefined => {
    for (const node of root.querySelectorAll<HTMLElement>(selector)) {
      if (modal && !modal.contains(node)) continue;
      const dialog = node.closest<HTMLDialogElement>('dialog');
      if (dialog && !dialog.open) continue;
      const r = rectangle(node);
      if (!r.width || !r.height || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) continue;
      let clipped = false;
      for (let parent = node.parentElement; parent && parent !== root; parent = parent.parentElement) {
        let clips = clipping.get(parent);
        if (clips == null) { clips = /auto|scroll|hidden|clip/.test(getComputedStyle(parent).overflowY); clipping.set(parent, clips); }
        if (!clips) continue;
        const bounds = rectangle(parent);
        if (r.bottom <= bounds.top || r.top >= bounds.bottom || r.right <= bounds.left || r.left >= bounds.right) { clipped = true; break; }
      }
      if (!clipped) return { x: r.left + r.width / 2, y: r.top + r.height / 2, size: Math.min(r.width, r.height) };
    }
  };
}

export function visiblePoint(root: HTMLElement, selector: string): Point | undefined {
  return pointReader(root)(selector);
}

export function captureGeometry(root: HTMLElement, previous = new Map<string, Point>()) {
  const out = new Map(previous);
  const read = pointReader(root);
  const capture = (selector: string) => { const point = read(selector); if (point) out.set(selector, point); };
  for (const node of root.querySelectorAll<HTMLElement>('[data-azul-board-player]')) {
    const id = node.dataset.azulBoardPlayer!;
    capture(boardSelector(id)); capture(`${boardSelector(id)} .az-floor`);
    for (let row = 0; row < 5; row++) {
      for (let slot = 0; slot <= row; slot++) capture(patternSelector(id, row, slot));
      for (let col = 0; col < 5; col++) capture(wallSelector(id, row, col));
    }
    for (let slot = 0; slot < 7; slot++) capture(floorSelector(id, slot));
  }
  for (const node of root.querySelectorAll<HTMLElement>('[data-azul-factory]')) {
    const id = node.dataset.azulFactory!;
    for (let color = 0; color < 5; color++) {
      const selector = `[data-azul-factory="${id}"] .az-tile-${color}`;
      capture(selector);
    }
  }
  for (const node of root.querySelectorAll<HTMLElement>('.az-center-groups [data-azul-color]')) {
    const selector = `.az-center-groups [data-azul-color="${node.dataset.azulColor}"] .az-tile`;
    capture(selector);
  }
  for (const node of root.querySelectorAll<HTMLElement>('[data-azul-score-player]')) capture(scoreSelector(node.dataset.azulScorePlayer!));
  capture('.az-observed-action .az-tile'); capture('.az-placement-summary > header > .az-tile');
  return out;
}

export function connectionCells(beforeWall: boolean[][], moves: readonly AzulWallMove[]) {
  const wall = beforeWall.map(row => [...row]);
  return [...moves].sort((a, b) => a.row - b.row).map(move => {
    wall[move.row][move.col] = true;
    const horizontal = [{ row: move.row, col: move.col }], vertical = [{ row: move.row, col: move.col }];
    for (let col = move.col - 1; col >= 0 && wall[move.row][col]; col--) horizontal.unshift({ row: move.row, col });
    for (let col = move.col + 1; col < 5 && wall[move.row][col]; col++) horizontal.push({ row: move.row, col });
    for (let row = move.row - 1; row >= 0 && wall[row][move.col]; row--) vertical.unshift({ row, col: move.col });
    for (let row = move.row + 1; row < 5 && wall[row][move.col]; row++) vertical.push({ row, col: move.col });
    return { move, lines: [horizontal, vertical].filter(line => line.length > 1) };
  });
}

export function buildPlan(scene: Scene, root: HTMLElement, mobile: boolean, coordinates?: ReadonlyMap<string, Point>): Plan {
  const plan: Plan = { flights: [], sparks: [], traces: [], labels: [], duration: 900 };
  const position = (selector: string) => coordinates ? coordinates.get(selector) : visiblePoint(root, selector);
  const anchor = (selector: string, fallback?: Point): Anchor => ({ selector, fallback: position(selector) ?? scene.geometry.get(selector) ?? fallback ?? { x: innerWidth / 2, y: innerHeight / 2, size: 28 } });
  const gold = getComputedStyle(root).getPropertyValue('--game-accent').trim() || '#edc585';
  if (scene.kind === 'take' && scene.action) {
    const pickDelay = scene.pickDelay ?? 0;
    const a = scene.action, id = a.playerID;
    const board = scene.before.playerData[id];
    if (!board || !root.querySelector(boardSelector(id))) return plan;
    const chip = position('.az-observed-action .az-tile');
    const source = a.source < 0 ? `.az-center-groups [data-azul-color="${a.color}"] .az-tile` : `[data-azul-factory="${a.source}"] .az-tile-${a.color}`;
    const origin = scene.geometry.get(source) ?? position(source) ?? scene.origin ?? chip ?? position(boardSelector(id)) ?? { x: innerWidth / 2, y: 110, size: 28 };
    const firstFloor = board.floor.length + (a.first ? 1 : 0);
    const count = Math.min(a.count, 16);
    for (let i = 0; i < count; i++) {
      const floor = i >= a.placed;
      const slot = floor ? Math.min(6, firstFloor + i - a.placed) : a.row - board.lines[a.row].count - i;
      const selector = floor ? floorSelector(id, slot) : patternSelector(id, a.row, slot);
      if (!position(selector)) continue;
      const target = anchor(selector);
      const delay = pickDelay + i * (count > 8 ? 24 : 44), duration = mobile ? 460 : 540;
      plan.flights.push({ from: { fallback: { ...origin, x: origin.x + (i % 3 - 1) * 5 } }, to: target, color: a.color, delay, duration, arc: floor ? 30 : mobile ? 42 : 90, fade: floor && firstFloor + i - a.placed >= 7 });
      plan.sparks.push({ anchor: target, delay: delay + duration, color: floor ? '#e2af78' : gold, count: mobile ? 12 : 20, floor });
      plan.duration = Math.max(plan.duration, delay + duration + 560);
    }
    if (a.first && board.floor.length < 7) {
      const target = anchor(floorSelector(id, board.floor.length));
      plan.flights.push({ from: { fallback: origin }, to: target, color: 5, delay: pickDelay + 60, duration: 420, arc: 30 });
    }
    const label = a.row < 0 ? floorSelector(id, Math.min(6, board.floor.length)) : patternSelector(id, a.row, a.row);
    if (position(label)) plan.labels.push({ anchor: anchor(label), delay: pickDelay + 540, text: a.row < 0 ? `地板 ${a.count} 块` : `放入 ${a.placed} 块` });
    // Only draw the unchosen colors if the real center is visible on this table.
    if (a.source >= 0) scene.before.roomData.factories[a.source].filter(color => color !== a.color).forEach((color, index) => {
      const to = `.az-center-groups [data-azul-color="${color}"] .az-tile`;
      const from = `[data-azul-factory="${a.source}"] .az-tile-${color}`;
      if (!position(to) || !scene.geometry.has(from)) return;
      plan.flights.push({ from: { fallback: scene.geometry.get(from)! }, to: anchor(to), color, delay: pickDelay + index * 35, duration: 360, arc: 30 });
    });
    const landing = Math.max(0, ...plan.flights.map(flight => flight.delay + flight.duration));
    plan.duration = Math.max(plan.duration, landing + (scene.landingHold ?? 0));
  } else if (scene.kind === 'wall' && scene.boardPlayer) {
    const id = scene.boardPlayer, result = scene.after.roomData.roundResults[id], before = scene.before.playerData[id];
    if (!result || !before) return plan;
    for (const [index, { move, lines }] of connectionCells(before.wall, result.moves).entries()) {
      const to = wallSelector(id, move.row, move.col);
      if (!position(to)) continue;
      const delay = 100 + index * WALL_ROW_INTERVAL, landing = delay + 420;
      plan.flights.push({ from: anchor(patternSelector(id, move.row, move.row)), to: anchor(to), color: move.color, delay, duration: 420, arc: mobile ? 28 : 40 });
      plan.sparks.push({ anchor: anchor(to), delay: landing, color: gold, count: mobile ? 24 : 36 });
      plan.labels.push({ anchor: anchor(to), delay: landing + 35, text: `+${move.points}` });
      for (const line of lines) plan.traces.push({ delay: landing, anchors: line.map(cell => anchor(wallSelector(id, cell.row, cell.col))) });
      for (let slot = 0; slot < move.row; slot++) {
        const from = anchor(patternSelector(id, move.row, slot));
        plan.flights.push({ from, to: { fallback: { ...from.fallback, x: from.fallback.x - 10, y: from.fallback.y + 20 } }, color: move.color, delay: delay + slot * 24, duration: 300, arc: 6, fade: true });
      }
      plan.duration = Math.max(plan.duration, landing + 800);
    }
    const floorDelay = result.moves.length * WALL_ROW_INTERVAL + 100;
    if (result.penalty > 0 && position(`${boardSelector(id)} .az-floor`)) {
      plan.labels.push({ anchor: anchor(`${boardSelector(id)} .az-floor`), delay: floorDelay, text: `−${result.penalty}`, danger: true });
      plan.sparks.push({ anchor: anchor(`${boardSelector(id)} .az-floor`), delay: floorDelay, color: '#e2af78', count: 14, floor: true });
      plan.duration = Math.max(plan.duration, floorDelay + 750);
    }
  } else if (scene.kind === 'round') {
    scene.after.roomData.playerOrder.forEach((id, index) => {
      const result = scene.after.roomData.roundResults[id];
      const selector = scoreSelector(id);
      if (!result || !position(selector)) return;
      const delta = result.after - result.before;
      plan.labels.push({ anchor: anchor(selector), delay: index * 90, text: `${delta > 0 ? '+' : ''}${delta} 分`, danger: delta < 0 });
      plan.sparks.push({ anchor: anchor(selector), delay: index * 90, color: delta < 0 ? '#e2af78' : gold, count: mobile ? 12 : 20 });
    });
  }
  for (const label of plan.labels) plan.duration = Math.max(plan.duration, label.delay + 750);
  for (const spark of plan.sparks) plan.duration = Math.max(plan.duration, spark.delay + 560);
  if (scene.kind === 'take' && scene.landingHold != null) {
    plan.duration = Math.max(0, ...plan.flights.map(flight => flight.delay + flight.duration)) + scene.landingHold;
  }
  return plan;
}
