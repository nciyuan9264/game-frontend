import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type HTMLAttributes } from 'react';
import { Focus, Minus, Plus } from 'lucide-react';
import type { CarcassonneClaim, CarcassonneRegion } from '@/api/generated/game-platform';
import { TileArt, Meeple, FeatureTint } from '../Artwork';
import { COLORS, type Tile, type Feature } from '../../model/types';
import { tileFeatures } from '../../model/catalog';
import { boardMeeplePlacement } from '../../model/geometry';
import { useBoardMotion } from '../../hooks/useBoardMotion';
import { BOARD_MOTION, boardClaimKey, boardMinimumZoom, boardTileKey, type BoardObservation } from '../../model/board-motion';

const MapTileArt = memo(TileArt), MapFeatureTint = memo(FeatureTint), MapMeeple = memo(Meeple);
const BoardMeeple = memo(function BoardMeeple({ tile, feature, owner, order, preview = false, opacity = 1, offset = 0, scale = 1 }: { tile: Tile; feature: Feature; owner: string; order: string[]; preview?: boolean; opacity?: number; offset?: number; scale?: number }) {
  const position = boardMeeplePlacement(tile, feature), index = Math.max(0, order.indexOf(owner));
  return <g transform={`translate(${position.x} ${position.y})`} pointerEvents="none" opacity={preview ? .65 : 1}
    data-board-meeple={feature.id} data-meeple-owner={owner} data-meeple-tile={`${tile.x},${tile.y}`} data-meeple-preview={preview || undefined}>
    <g opacity={opacity} transform={`translate(0 ${offset}) scale(${scale})`} data-meeple-arrival>
    <g transform={feature.kind === 'field' ? 'rotate(90)' : undefined}>
      <MapMeeple x={-position.width / 2} y={-position.height / 2} width={position.width} height={position.height} color={COLORS[index]} number={index + 1} />
    </g></g>
  </g>;
});

export interface BoardProps extends HTMLAttributes<HTMLElement> {
  tiles: Tile[]; claims: CarcassonneClaim[]; order: string[]; options?: Tile[];
  selected?: Tile; highlight?: CarcassonneRegion; onPick?: (tile: Tile) => void;
  minTileSize?: number; focusTile?: Tile;
  previewClaim?: { tile: Tile; feature: Feature; owner: string };
  interaction?: 'tile' | 'meeple' | 'readonly';
  observation?: BoardObservation;
  playerNames?: Record<string, string>;
}
export function Board({ tiles, claims, order, options = [], selected, highlight, onPick, minTileSize = 0, focusTile, previewClaim, interaction = options.length ? 'tile' : 'readonly', observation, playerNames = {}, className = '', ...props }: BoardProps) {
  const container = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef({ moved: false, distance: 0 });
  const all = tiles.concat(options, selected ? [selected] : []);
  const minX = Math.min(...all.map(tile => tile.x), -1), maxX = Math.max(...all.map(tile => tile.x), 1);
  const minY = Math.min(...all.map(tile => tile.y), -1), maxY = Math.max(...all.map(tile => tile.y), 1);
  const placementScale = minTileSize / 72;
  const naturalFitScale = Math.min(Math.max(1,size.width-32)/((maxX-minX+1)*72), Math.max(1,size.height-32)/((maxY-minY+1)*72),1.8);
  const fitScale = Math.max(.01, placementScale, naturalFitScale);
  const minimumScale = boardMinimumZoom(naturalFitScale);
  const fit = { x:(minX+maxX+1)*36, y:(minY+maxY+1)*36, scale:fitScale };
  if(focusTile){fit.x=focusTile.x*72+36;fit.y=focusTile.y*72+36;}
  else if(fitScale===placementScale&&options[0]){fit.x=options[0].x*72+36;fit.y=options[0].y*72+36;}
  const motion = useBoardMotion({ tiles, claims, observation, size, fit, minimumScale,
    previewKey: previewClaim ? boardClaimKey(previewClaim.tile, previewClaim.feature.id, previewClaim.owner) : undefined });
  const { view, zoom, pan } = motion;
  const cue = motion.frame.active ?? motion.frame.receipt;
  const cueColor = cue ? COLORS[Math.max(0, order.indexOf(cue.owner))] : undefined;
  const cueReturned = cue?.kind === 'meeple' && !claims.some(claim => boardClaimKey(claim, claim.feature, claim.owner) === boardClaimKey(cue.tile, cue.feature!.id, cue.owner));
  const cueLabel = cue ? `${playerNames[cue.owner] ?? '同桌'} · ${motion.frame.active ? cue.kind === 'tile' ? '拼入地块' : '放置随从' : cue.kind === 'tile' ? '地块已落稳' : cueReturned ? '随从已收回' : '随从已落稳'}` : undefined;
  const placedMeeples = useMemo(() => claims.flatMap(claim => { const tile = tiles.find(tile => tile.x === claim.x && tile.y === claim.y), feature = tile && tileFeatures(tile).find(feature => feature.id === claim.feature); return tile && feature ? [{ claim, tile, feature }] : []; }), [claims, tiles]);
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
  useEffect(() => {
    const cancel = () => {
      const svg = container.current?.querySelector('svg');
      for (const id of pointers.current.keys()) if (svg?.hasPointerCapture?.(id)) svg.releasePointerCapture(id);
      pointers.current.clear(); drag.current = { moved: false, distance: 0 };
    };
    const hidden = () => { if (document.hidden) cancel(); };
    window.addEventListener('resize', cancel); document.addEventListener('visibilitychange', hidden);
    return () => { window.removeEventListener('resize', cancel); document.removeEventListener('visibilitychange', hidden); };
  }, []);
  const label = (index: number) => index < 26 ? String.fromCharCode(65 + index) : String(index + 1);
  return <section {...props} className={`cc-map ${className}`} aria-label={props['aria-label'] ?? '拼城地图'} data-carcassonne-motion={motion.frame.active?.kind ?? 'idle'} data-carcassonne-motion-phase={motion.phase}>
    <div className="cc-map-toolbar"><span title={cueLabel} style={{ color: cue ? 'var(--cc-ink, #365442)' : undefined }}>{cue && <i className="cc-motion-owner" style={{ background: cueColor }} aria-hidden="true" />}{cueLabel ?? `${tiles.length} 块地 · 拖动查看`}</span><nav><button type="button" aria-label="缩小地图" disabled={view.scale <= minimumScale + .000001} onClick={() => zoom(.8, view)}><Minus size={17} /></button><button type="button" aria-label="适应地图" onClick={() => motion.fitToMap(view)}><Focus size={17} /></button><button type="button" aria-label="放大地图" onClick={() => zoom(1.25, view)}><Plus size={17} /></button></nav></div>
    <span className="cc-motion-announcement" role="status" aria-live="polite">{cueLabel}</span>
    <div ref={container} className="cc-map-viewport"><svg viewBox={`0 0 ${Math.max(1,size.width)} ${Math.max(1,size.height)}`} aria-label="地图地块和可放置位置" role="img" onWheel={event => { event.preventDefault(); if (event.ctrlKey) zoom(event.deltaY < 0 ? 1.08 : .92); else pan(-event.deltaX,-event.deltaY); }}
      onPointerDown={event => { if (!pointers.current.has(event.pointerId)) motion.beginGesture(view); const point = { x: event.clientX, y: event.clientY }; if (!pointers.current.size) drag.current = { moved: false, distance: 0 }; pointers.current.set(event.pointerId, point); if (pointers.current.size > 1) drag.current.moved = true; event.currentTarget.setPointerCapture(event.pointerId); }}
      onPointerMove={event => { const old = pointers.current.get(event.pointerId); if (!old) return; const next = { x: event.clientX, y: event.clientY }; const dx = next.x - old.x, dy = next.y - old.y; drag.current.distance += Math.hypot(dx, dy); if (drag.current.distance > 6) drag.current.moved = true; const other = [...pointers.current.entries()].find(([id]) => id !== event.pointerId)?.[1]; if (other) { drag.current.moved = true; const before = Math.hypot(old.x - other.x, old.y - other.y), after = Math.hypot(next.x - other.x, next.y - other.y); if (before > 0) zoom(after / before); } else pan(dx,dy); pointers.current.set(event.pointerId, next); }}
      onPointerUp={event => { const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-map-candidate]'); const index = Number(target?.getAttribute('data-map-candidate')); if (pointers.current.has(event.pointerId)) { motion.endGesture(); if (target && !drag.current.moved && options[index]) onPick?.(options[index]); } pointers.current.delete(event.pointerId); if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }} onPointerCancel={event => { if (pointers.current.has(event.pointerId)) motion.endGesture(); pointers.current.delete(event.pointerId); }}>
      {size.width>0&&size.height>0&&<g transform={`translate(${size.width/2} ${size.height/2}) scale(${view.scale}) translate(${-view.x} ${-view.y})`}>
        {tiles.map(tile => { const appearance = motion.appearance('tile', boardTileKey(tile)); return <g key={`${tile.x},${tile.y}`} transform={`translate(${tile.x * 72} ${tile.y * 72})`} data-board-tile={boardTileKey(tile)}><g opacity={appearance.opacity} transform={`translate(36 ${36 + appearance.offset}) scale(${appearance.scale}) translate(-36 -36)`} data-tile-arrival><MapTileArt x={1} y={1} width={70} height={70} type={tile.type} rot={tile.rot} /></g></g>; })}
        {highlight?.parts.map(part => <g key={part.key} transform={`translate(${part.tile.x * 72} ${part.tile.y * 72})`}><MapFeatureTint x={1} y={1} width={70} height={70} tile={part.tile} feature={part.feature} /></g>)}
        {options.map((tile, index) => <g key={`${tile.x},${tile.y}`} transform={`translate(${tile.x * 72} ${tile.y * 72})`} data-map-candidate={index} role="button" tabIndex={0} aria-label={`地图候选 ${label(index)}`} aria-pressed={selected?.x === tile.x && selected?.y === tile.y} onClick={event => { if (event.detail === 0) { motion.manual(view); onPick?.(tile); } }} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); motion.manual(view); onPick?.(tile); } }} style={{ cursor: 'pointer' }}><rect x={3} y={3} width={66} height={66} rx={5} fill="#e4e9d9" fillOpacity={.7} stroke="#6f8a60" strokeWidth={1.4} strokeDasharray="4 4" /><circle cx={36} cy={36} r={17} fill="#fffef8" stroke="#6f8a60" /><text x={36} y={41} textAnchor="middle" fill="#365442" fontSize={15} fontWeight={600}>{label(index)}</text></g>)}
        {selected && <g transform={`translate(${selected.x * 72} ${selected.y * 72})`} pointerEvents="none"><MapTileArt x={1} y={1} width={70} height={70} type={selected.type} rot={selected.rot} /><rect x={1} y={1} width={70} height={70} rx={4} fill="none" stroke="#b75c3d" strokeWidth={3} /></g>}
        {placedMeeples.map(({ claim, tile, feature }) => <BoardMeeple key={`${claim.x},${claim.y}|${claim.feature}`} tile={tile} feature={feature} owner={claim.owner} order={order} {...motion.appearance('meeple', boardClaimKey(tile, claim.feature, claim.owner))} />)}
        {motion.frame.active?.kind === 'meeple' && !claims.some(claim => boardClaimKey(claim, claim.feature, claim.owner) === boardClaimKey(motion.frame.active!.tile, motion.frame.active!.feature!.id, motion.frame.active!.owner)) && <BoardMeeple tile={motion.frame.active.tile} feature={motion.frame.active.feature!} owner={motion.frame.active.owner} order={order} {...{ ...motion.appearance('meeple', boardClaimKey(motion.frame.active.tile, motion.frame.active.feature!.id, motion.frame.active.owner)), opacity: motion.appearance('meeple', boardClaimKey(motion.frame.active.tile, motion.frame.active.feature!.id, motion.frame.active.owner)).opacity * Math.max(0, Math.min(1, (motion.frame.lead + BOARD_MOTION.meeple + BOARD_MOTION.hold - motion.frame.elapsed) / 200)) }} />}
        {previewClaim && <BoardMeeple {...previewClaim} order={order} preview />}
        {cue && <g transform={`translate(${cue.tile.x * 72} ${cue.tile.y * 72})`} pointerEvents="none" data-board-motion-cue={cue.id}><rect x="1" y="1" width="70" height="70" rx="4" fill="none" stroke={cueColor} strokeWidth="2.5" opacity={motion.frame.active ? .9 : .55} />{cue.kind === 'meeple' && cue.feature && <MapFeatureTint x={1} y={1} width={70} height={70} tile={cue.tile} feature={cue.feature} color={cueColor} />}</g>}
      </g>}
    </svg></div><footer className="cc-map-legend"><span>{interaction === 'meeple' ? '绿色区域 · 当前驻守选择' : interaction === 'tile' ? '绿色空位 · 当前方向可放' : '拖动或缩放 · 查看地图'}</span><span>{interaction === 'meeple' ? '半透明随从 · 确认后驻守' : interaction === 'tile' ? '陶土边框 · 待确认地块' : '随从位置 · 已确认驻守'}</span></footer>
  </section>;
}
