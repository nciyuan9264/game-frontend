import { useLayoutEffect, useRef, useState, type HTMLAttributes } from 'react';
import { Focus, Minus, Plus } from 'lucide-react';
import type { CarcassonneClaim, CarcassonneRegion } from '@/api/generated/game-platform';
import { TileArt, Meeple, FeatureTint } from '../Artwork';
import { COLORS, type Tile, type Feature } from '../../model/types';
import { tileFeatures } from '../../model/catalog';
import { boardMeeplePlacement } from '../../model/geometry';

function BoardMeeple({ tile, feature, owner, order, preview = false }: { tile: Tile; feature: Feature; owner: string; order: string[]; preview?: boolean }) {
  const position = boardMeeplePlacement(tile, feature), index = Math.max(0, order.indexOf(owner));
  return <g transform={`translate(${position.x} ${position.y})`} pointerEvents="none" opacity={preview ? .65 : 1}
    data-board-meeple={feature.id} data-meeple-owner={owner} data-meeple-tile={`${tile.x},${tile.y}`} data-meeple-preview={preview || undefined}>
    <g transform={feature.kind === 'field' ? 'rotate(90)' : undefined}>
      <Meeple x={-position.width / 2} y={-position.height / 2} width={position.width} height={position.height} color={COLORS[index]} number={index + 1} />
    </g>
  </g>;
}

export interface BoardProps extends HTMLAttributes<HTMLElement> {
  tiles: Tile[]; claims: CarcassonneClaim[]; order: string[]; options?: Tile[];
  selected?: Tile; highlight?: CarcassonneRegion; onPick?: (tile: Tile) => void;
  minTileSize?: number; focusTile?: Tile;
  previewClaim?: { tile: Tile; feature: Feature; owner: string };
  interaction?: 'tile' | 'meeple' | 'readonly';
}
export function Board({ tiles, claims, order, options = [], selected, highlight, onPick, minTileSize = 0, focusTile, previewClaim, interaction = options.length ? 'tile' : 'readonly', className = '', ...props }: BoardProps) {
  const container = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [camera, setCamera] = useState<{ x:number; y:number; scale:number }>();
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef({ moved: false, distance: 0 });
  const all = tiles.concat(options, selected ? [selected] : []);
  const minX = Math.min(...all.map(tile => tile.x), -1), maxX = Math.max(...all.map(tile => tile.x), 1);
  const minY = Math.min(...all.map(tile => tile.y), -1), maxY = Math.max(...all.map(tile => tile.y), 1);
  const minimumScale = minTileSize / 72;
  const fitScale = Math.max(.01, minimumScale, Math.min(Math.max(1,size.width-32)/((maxX-minX+1)*72), Math.max(1,size.height-32)/((maxY-minY+1)*72),1.8));
  const fit = { x:(minX+maxX+1)*36, y:(minY+maxY+1)*36, scale:fitScale };
  if(focusTile){fit.x=focusTile.x*72+36;fit.y=focusTile.y*72+36;}
  else if(fitScale===minimumScale&&options[0]){fit.x=options[0].x*72+36;fit.y=options[0].y*72+36;}
  const view = camera ?? fit;
  const {x:fitX,y:fitY,scale:fitZoom}=fit;
  // A new viewport may move the screen center; game updates keep the world camera.
  useLayoutEffect(()=>{if(size.width&&size.height)setCamera(previous=>previous??{x:fitX,y:fitY,scale:fitZoom});},[size.width,size.height,fitX,fitY,fitZoom]);
  useLayoutEffect(()=>{
    const node=container.current;if(!node)return;
    let frame=0;
    const measure=()=>{frame=0;const r=node.getBoundingClientRect();if(r.width<1||r.height<1)return;
      const next={width:Math.round(r.width*64)/64,height:Math.round(r.height*64)/64};
      setSize(previous=>Math.abs(previous.width-next.width)<.5&&Math.abs(previous.height-next.height)<.5?previous:next);
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure)};
    measure();const observer=new ResizeObserver(schedule);observer.observe(node);window.addEventListener('resize',schedule);
    return()=>{observer.disconnect();window.removeEventListener('resize',schedule);cancelAnimationFrame(frame)};
  },[]);
  const zoom = (factor:number)=>setCamera(previous=>{const current=previous??fit;return{...current,scale:Math.max(Math.max(.1,minimumScale),Math.min(7,current.scale*factor))}});
  const pan = (dx:number,dy:number)=>setCamera(previous=>{const current=previous??fit;return{...current,x:current.x-dx/current.scale,y:current.y-dy/current.scale}});
  const label = (index: number) => index < 26 ? String.fromCharCode(65 + index) : String(index + 1);
  return <section {...props} className={`cc-map ${className}`} aria-label={props['aria-label'] ?? '拼城地图'}><div className="cc-map-toolbar"><span>{tiles.length} 块地 · 拖动查看</span><nav><button type="button" aria-label="缩小地图" disabled={minTileSize > 0 && view.scale <= minimumScale + .001} onClick={() => zoom(.8)}><Minus size={17} /></button><button type="button" aria-label="适应地图" onClick={() => setCamera(fit)}><Focus size={17} /></button><button type="button" aria-label="放大地图" onClick={() => zoom(1.25)}><Plus size={17} /></button></nav></div>
    <div ref={container} className="cc-map-viewport"><svg viewBox={`0 0 ${Math.max(1,size.width)} ${Math.max(1,size.height)}`} aria-label="地图地块和可放置位置" role="img" onWheel={event => { event.preventDefault(); if (event.ctrlKey) zoom(event.deltaY < 0 ? 1.08 : .92); else pan(-event.deltaX,-event.deltaY); }}
      onPointerDown={event => { const point = { x: event.clientX, y: event.clientY }; if (!pointers.current.size) drag.current = { moved: false, distance: 0 }; pointers.current.set(event.pointerId, point); if (pointers.current.size > 1) drag.current.moved = true; event.currentTarget.setPointerCapture(event.pointerId); }}
      onPointerMove={event => { const old = pointers.current.get(event.pointerId); if (!old) return; const next = { x: event.clientX, y: event.clientY }; const dx = next.x - old.x, dy = next.y - old.y; drag.current.distance += Math.hypot(dx, dy); if (drag.current.distance > 6) drag.current.moved = true; const other = [...pointers.current.entries()].find(([id]) => id !== event.pointerId)?.[1]; if (other) { drag.current.moved = true; const before = Math.hypot(old.x - other.x, old.y - other.y), after = Math.hypot(next.x - other.x, next.y - other.y); if (before > 0) zoom(after / before); } else pan(dx,dy); pointers.current.set(event.pointerId, next); }}
      onPointerUp={event => { const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-map-candidate]'); const index = Number(target?.getAttribute('data-map-candidate')); if (pointers.current.has(event.pointerId) && target && !drag.current.moved && options[index]) onPick?.(options[index]); pointers.current.delete(event.pointerId); if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }} onPointerCancel={event => pointers.current.delete(event.pointerId)}>
      {size.width>0&&size.height>0&&<g transform={`translate(${size.width/2} ${size.height/2}) scale(${view.scale}) translate(${-view.x} ${-view.y})`}>
        {tiles.map(tile => <g key={`${tile.x},${tile.y}`} transform={`translate(${tile.x * 72} ${tile.y * 72})`}><TileArt x={1} y={1} width={70} height={70} type={tile.type} rot={tile.rot} /></g>)}
        {highlight?.parts.map(part => <g key={part.key} transform={`translate(${part.tile.x * 72} ${part.tile.y * 72})`}><FeatureTint x={1} y={1} width={70} height={70} tile={part.tile} feature={part.feature} /></g>)}
        {options.map((tile, index) => <g key={`${tile.x},${tile.y}`} transform={`translate(${tile.x * 72} ${tile.y * 72})`} data-map-candidate={index} role="button" tabIndex={0} aria-label={`地图候选 ${label(index)}`} aria-pressed={selected?.x === tile.x && selected?.y === tile.y} onClick={event => { if (event.detail === 0) onPick?.(tile); }} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onPick?.(tile); } }} style={{ cursor: 'pointer' }}><rect x={3} y={3} width={66} height={66} rx={5} fill="#e4e9d9" fillOpacity={.7} stroke="#6f8a60" strokeWidth={1.4} strokeDasharray="4 4" /><circle cx={36} cy={36} r={17} fill="#fffef8" stroke="#6f8a60" /><text x={36} y={41} textAnchor="middle" fill="#365442" fontSize={15} fontWeight={600}>{label(index)}</text></g>)}
        {selected && <g transform={`translate(${selected.x * 72} ${selected.y * 72})`} pointerEvents="none"><TileArt x={1} y={1} width={70} height={70} type={selected.type} rot={selected.rot} /><rect x={1} y={1} width={70} height={70} rx={4} fill="none" stroke="#b75c3d" strokeWidth={3} /></g>}
        {claims.map(claim => { const tile = tiles.find(value => value.x === claim.x && value.y === claim.y); const feature = tile && tileFeatures(tile).find(value => value.id === claim.feature); return tile && feature && <BoardMeeple key={`${claim.x},${claim.y}|${claim.feature}`} tile={tile} feature={feature} owner={claim.owner} order={order} />; })}
        {previewClaim && <BoardMeeple {...previewClaim} order={order} preview />}
      </g>}
    </svg></div><footer className="cc-map-legend"><span>{interaction === 'meeple' ? '绿色区域 · 当前驻守选择' : interaction === 'tile' ? '绿色空位 · 当前方向可放' : '拖动或缩放 · 查看地图'}</span><span>{interaction === 'meeple' ? '半透明随从 · 确认后驻守' : interaction === 'tile' ? '陶土边框 · 待确认地块' : '随从位置 · 已确认驻守'}</span></footer>
  </section>;
}
