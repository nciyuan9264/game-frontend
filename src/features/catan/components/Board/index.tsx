import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { LocateFixed, Minus, Plus } from 'lucide-react';
import type { CatanBoard, CatanBuildOption } from '@/api/generated/game-platform';
import atlas from '../../assets/terrain-atlas.webp';
import { playerColors, resources } from '../../model/types';
import type { CatanPlayEffect } from '../../model/play-effects';
export const vertexPoint = (vertex: { x: number; y: number }) => ({ x: vertex.x * 24 * Math.sqrt(3), y: vertex.y * 24 });
export function optionPoint(board: CatanBoard, option: Pick<CatanBuildOption, 'kind' | 'target'>) {
  if (option.kind !== 'road') return vertexPoint(board.vertices[option.target]);
  const edge = board.edges[option.target], a = vertexPoint(board.vertices[edge.a]), b = vertexPoint(board.vertices[edge.b]);
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
export function Board({ board, robber, players, playerNames = {}, footer, candidates = [], selected, onSelect, enabled = false, robberMode = false, onInspect, effect }: {
  board: CatanBoard; robber: number; players: string[]; playerNames?: Record<string, string>; footer?: ReactNode; candidates?: CatanBuildOption[]; selected?: number; onSelect?: (target: number) => void; enabled?: boolean; robberMode?: boolean; onInspect?: (message: string) => void; effect?: CatanPlayEffect;
}) {
  const id = useId().replace(/:/g, '');
  const [view, setView] = useState({ x: 0, y: 0, zoom: 1 });
  const groupRef = useRef<SVGGElement>(null);
  const robberRef = useRef<SVGGElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const origin = useRef({ x: 0, y: 0, moved: false });
  const pinch = useRef<{ distance: number; zoom: number }>();
  const color = (owner: string) => playerColors[Math.max(0, players.indexOf(owner)) % 4];
  const ownerName = (owner: string) => playerNames[owner] || '玩家 ' + (Math.max(0, players.indexOf(owner)) + 1);
  const point = (option: CatanBuildOption) => robberMode ? { x: (2 * board.tiles[option.target].q + board.tiles[option.target].r) * 24 * Math.sqrt(3), y: board.tiles[option.target].r * 72 } : optionPoint(board, option);
  const zoom = (change: number) => setView(value => ({ ...value, zoom: Math.max(1, Math.min(2.5, value.zoom + change)), ...(value.zoom + change <= 1 ? { x: 0, y: 0 } : {}) }));
  const reset = () => setView({ x: 0, y: 0, zoom: 1 });
  const hit = (x: number, y: number) => {
    if (!enabled || !onSelect) return;
    const matrix = groupRef.current?.getScreenCTM();
    if (!matrix) return;
    let distance = 23, target: number | undefined;
    for (const candidate of candidates) {
      const p = point(candidate), screen = new DOMPoint(p.x, p.y).matrixTransform(matrix), d = Math.hypot(screen.x - x, screen.y - y);
      if (d < distance) { distance = d; target = candidate.target; }
    }
    if (target != null) onSelect(target);
  };
  const terrain = [0, 3, 2, 1, 4, -1];
  const roads = board.edges.filter(edge => edge.owner);
  const roadPath = roads.map(edge => { const a = vertexPoint(board.vertices[edge.a]), b = vertexPoint(board.vertices[edge.b]); return 'M' + a.x + ' ' + a.y + 'L' + b.x + ' ' + b.y; }).join(' ');
  const robberTile = board.tiles.find(tile => tile.id === robber);
  const previousRobber = board.tiles.find(tile => tile.id === effect?.robberFrom);
  const robberX = robberTile ? (2 * robberTile.q + robberTile.r) * 24 * Math.sqrt(3) : 0, robberY = (robberTile?.r ?? 0) * 72;
  const fromX = previousRobber ? (2 * previousRobber.q + previousRobber.r) * 24 * Math.sqrt(3) : robberX, fromY = previousRobber ? previousRobber.r * 72 : robberY;
  const moveKey = previousRobber ? effect?.key : undefined;
  useLayoutEffect(() => {
    if (!moveKey || !robberRef.current?.animate) return;
    const animation = robberRef.current.animate([{ transform: 'translate(' + fromX + 'px,' + fromY + 'px)' }, { transform: 'translate(' + robberX + 'px,' + robberY + 'px)' }], { duration: 380, easing: 'cubic-bezier(.2,.7,.3,1)' });
    animation.id = 'catan-robber-move';
    return () => animation.cancel();
  }, [moveKey, fromX, fromY, robberX, robberY]);
  return <section className="ct-board" aria-label="卡坦岛地图">
    <div className="ct-board-tools"><button type="button" aria-label="缩小棋盘" onClick={() => zoom(-.25)} disabled={view.zoom <= 1}><Minus size={17} /></button><button type="button" aria-label="放大棋盘" onClick={() => zoom(.25)} disabled={view.zoom >= 2.5}><Plus size={17} /></button><button type="button" aria-label="复位棋盘" onClick={reset}><LocateFixed size={17} /></button></div>
    <svg viewBox="-255 -245 510 490" role="group" aria-label="卡坦岛棋盘，19 个六边形地形" tabIndex={0}
      onKeyDown={event => { if (event.target !== event.currentTarget) return; if (event.key === '+' || event.key === '=') zoom(.25); else if (event.key === '-') zoom(-.25); else if (event.key === 'Home' || event.key === '0') reset(); else if (event.key.startsWith('Arrow')) { event.preventDefault(); setView(value => ({ ...value, x: value.x + (event.key === 'ArrowLeft' ? 15 : event.key === 'ArrowRight' ? -15 : 0), y: value.y + (event.key === 'ArrowUp' ? 15 : event.key === 'ArrowDown' ? -15 : 0) })); } }}
      onPointerDown={event => { pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY }); origin.current = { x: event.clientX, y: event.clientY, moved: false }; event.currentTarget.setPointerCapture(event.pointerId); if (pointers.current.size === 2) { const [a, b] = [...pointers.current.values()]; pinch.current = { distance: Math.hypot(a.x - b.x, a.y - b.y), zoom: view.zoom }; origin.current.moved = true; } }}
      onPointerMove={event => { const previous = pointers.current.get(event.pointerId); if (!previous) return; pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY }); if (pointers.current.size === 2 && pinch.current) { const [a, b] = [...pointers.current.values()]; const next = Math.max(1, Math.min(2.5, pinch.current.zoom * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, pinch.current.distance))); setView(value => ({ ...value, zoom: next })); origin.current.moved = true; } else if (view.zoom > 1 && Math.hypot(event.clientX - origin.current.x, event.clientY - origin.current.y) > 4) { const scale = 1 / (event.currentTarget.getScreenCTM()?.a ?? event.currentTarget.getBoundingClientRect().width / 510); setView(value => ({ ...value, x: value.x + (event.clientX - previous.x) * scale, y: value.y + (event.clientY - previous.y) * scale })); origin.current.moved = true; } }}
      onPointerUp={event => { const moved = origin.current.moved || Math.hypot(event.clientX - origin.current.x, event.clientY - origin.current.y) > 6; pointers.current.delete(event.pointerId); pinch.current = undefined; if (!moved) hit(event.clientX, event.clientY); }}
      onPointerCancel={event => { pointers.current.delete(event.pointerId); pinch.current = undefined; origin.current.moved = true; }}>
      <defs>{terrain.map((resource, index) => <pattern key={resource} id={`${id}-terrain-${resource}`} width="1" height="1" patternContentUnits="objectBoundingBox"><image href={atlas} width="3" height="2" x={-(index % 3)} y={-Math.floor(index / 3)} preserveAspectRatio="none" /></pattern>)}</defs>
      <g ref={groupRef} transform={`translate(${view.x} ${view.y}) scale(${view.zoom})`}>
        <circle r="235" fill="#244d4b" opacity=".35" /><circle r="242" fill="none" stroke="#8db5a635" strokeDasharray="2 8" />
        {board.tiles.map(tile => {
          const x = (2 * tile.q + tile.r) * 24 * Math.sqrt(3), y = tile.r * 72;
          const polygon = tile.vertices.map(v => { const p = vertexPoint(board.vertices[v]); return `${p.x},${p.y}`; }).join(' ');
          return <g key={tile.id}><polygon points={polygon} fill={`url(#${id}-terrain-${tile.resource})`} stroke="#eedcba" strokeWidth="1.7" /><polygon points={polygon} fill="#163d37" opacity=".16" pointerEvents="none" />
            {effect?.rollTotal === tile.number && tile.id !== robber && <polygon key={effect.key} points={polygon} className="ct-tile-harvest" fill="#f0dcaf" pointerEvents="none" data-catan-harvest={tile.id} />}
            {tile.id !== robber && tile.number > 0 && <g className="ct-number-token" transform={`translate(${x} ${y})`}><circle r="15" fill="#f0dcaf" stroke="#cfba87" strokeWidth="1" /><text y="5" textAnchor="middle" fill={tile.number === 6 || tile.number === 8 ? '#a54d32' : '#2f4137'} fontSize="14" fontWeight="700">{tile.number}</text><text y="24" textAnchor="middle" fill={tile.number === 6 || tile.number === 8 ? '#a54d32' : '#536452'} fontSize="6" letterSpacing="1">{'•'.repeat(6 - Math.abs(7 - tile.number))}</text></g>}
            <title>{tile.resource < 0 ? '沙漠' : `${resources[tile.resource]} ${tile.number}`}{tile.id === robber ? ' · 强盗阻断产出' : ''}</title>
          </g>;
        })}
        {board.ports.map((port, index) => { const a = vertexPoint(board.vertices[port.a]), b = vertexPoint(board.vertices[port.b]), x = (a.x + b.x) * .6, y = (a.y + b.y) * .6; const label = port.resource < 0 ? '通用港口' : `${resources[port.resource]}专用港口`; return <g key={index} role="button" tabIndex={0} aria-label={`查看${label} ${port.ratio}:1`} onPointerDown={event => event.stopPropagation()} onPointerUp={event => event.stopPropagation()} onClick={() => onInspect?.(`${label} · ${port.ratio}:1。只有在港口对应交叉点拥有村庄或城市，才取得兑换资格。`)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onInspect?.(`${label} · ${port.ratio}:1。需要在对应交叉点拥有建筑。`); } }}><path d={`M${(a.x + b.x) / 2} ${(a.y + b.y) / 2} ${x} ${y}`} stroke="#8db5a6" strokeWidth="1" /><circle cx={x} cy={y} r="14" fill="#315448" stroke="#8db5a680" /><text x={x} y={y + 3} fontSize="9" fill="#eedcba" textAnchor="middle">{port.ratio}:1</text></g>; })}
        <g className="ct-road-network" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={roadPath} stroke="#102a28" strokeWidth="11" data-catan-road-outline="outer" />
          <path d={roadPath} stroke="#fff0ce" strokeWidth="8" data-catan-road-outline="inner" />
        {roads.map(edge => {
          const a = vertexPoint(board.vertices[edge.a]), b = vertexPoint(board.vertices[edge.b]);
          return <g key={edge.id} className="ct-road" data-catan-piece="road" data-catan-edge={edge.id} role="img" aria-label={ownerName(edge.owner) + '的道路'}>
            <title>{ownerName(edge.owner)}的道路</title>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color(edge.owner)} strokeWidth="5.5" strokeLinecap="round" />
          </g>;
        })}</g>
        {effect?.roads.map(target => { const edge = board.edges[target], a = vertexPoint(board.vertices[edge.a]), b = vertexPoint(board.vertices[edge.b]); return <path key={effect.key + ':' + target} d={'M' + a.x + ' ' + a.y + 'L' + b.x + ' ' + b.y} pathLength="1" className="ct-road-built" stroke={color(edge.owner)} data-catan-built-road={target} fill="none" strokeWidth="9" strokeLinecap="round" pointerEvents="none" />; })}
        {board.vertices.filter(vertex => vertex.owner).map(vertex => {
          const p = vertexPoint(vertex), kind = vertex.level === 2 ? '城市' : '村庄';
          const shape = vertex.level === 2 ? 'M-11 9V-4l6-6 6 6V0l5-5 6 5v9Z' : 'M-9 9V-2l9-8 9 8v11Z';
          return <g key={vertex.id} transform={'translate(' + p.x + ' ' + p.y + ')'} className="ct-building" data-catan-piece={vertex.level === 2 ? 'city' : 'settlement'} role="img" aria-label={ownerName(vertex.owner) + '的' + kind}>
            <g key={effect?.buildings.includes(vertex.id) ? effect.key : 'settled'} className={effect?.buildings.includes(vertex.id) ? 'ct-building-land' : undefined} data-catan-built-building={effect?.buildings.includes(vertex.id) ? vertex.id : undefined}>
            <path d={shape} fill={color(vertex.owner)} stroke="#102a28" strokeWidth="5" strokeLinejoin="round" />
            <path d={shape} fill={color(vertex.owner)} stroke="#fff0ce" strokeWidth="2" strokeLinejoin="round" />
            <path d={vertex.level === 2 ? 'M-7 9V1h4v8Z M4 2h4v4H4Z' : 'M-2 9V2h4v7Z'} fill="#18312e" />
            </g><title>{ownerName(vertex.owner)}的{kind}</title>
          </g>;
        })}
        {robberTile && <g ref={robberRef} className={'ct-robber' + (moveKey ? ' ct-robber-moving' : '')} style={{ transform: 'translate(' + robberX + 'px,' + robberY + 'px)' }} role="img" aria-label="强盗" pointerEvents="none"><circle r="14" fill="#193230" stroke="#eedcba" /><circle cy="-5" r="4" fill="#eedcba" /><path d="M-7 8-4 0h8l3 8Z" fill="#eedcba" /></g>}
        {candidates.map((option, index) => { const p = point(option); return <g key={option.target} role="button" tabIndex={enabled ? 0 : -1} aria-label={`棋盘候选 ${String.fromCharCode(65 + index)}`} onKeyDown={event => { if (enabled && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onSelect?.(option.target); } }}><circle cx={p.x} cy={p.y} r="12" fill={selected === option.target ? '#b95833' : '#d9b47a'} stroke="#fff0ce" strokeWidth="2" /><text x={p.x} y={p.y + 4} textAnchor="middle" fill={selected === option.target ? '#fff0ce' : '#193230'} fontSize="11" fontWeight="700">{String.fromCharCode(65 + index)}</text></g>; })}
      </g>
    </svg>{footer && <footer className="ct-board-resources">{footer}</footer>}
  </section>;
}
