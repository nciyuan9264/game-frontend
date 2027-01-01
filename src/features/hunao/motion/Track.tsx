import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { FastForward, Flag, SkipForward, Star, Trophy } from 'lucide-react';
import type { HunaoRace, HunaoRacer, RoomPlayer } from '@/api/generated/game-platform';
import { useGameElementSize } from '@/components/GameUI/GameViewport';
import { useGameViewport } from '@/components/GameUI/GameViewport';
import { mobileTrackMetrics } from './track-metrics';
import { athlete, athleteArt, playerColor, wildTiles } from '../model/catalog';
import { useHunaoEffects } from './Effects';
import { DiceStage } from './Dice';
import { EventSpotlight } from './Ceremony';
import { runnerPath, type RaceCue } from './presentation';
import hero from '../assets/hero.webp';

type Placement = CSSProperties & Record<'--ring-column' | '--ring-row' | '--snake-column' | '--snake-row', number>;
function placement(index: number): Placement {
  let column: number, row: number;
  if (index < 10) { column = index + 3; row = 1; }
  else if (index < 14) { column = 13; row = index - 8; }
  else if (index < 25) { column = 26 - index; row = 6; }
  else { column = 1; row = 30 - index; }
  const position = index + 1, snakeRow = Math.floor(position / 6), snakeColumn = snakeRow % 2 ? 6 - position % 6 : position % 6 + 1;
  return { '--ring-column': column, '--ring-row': row, '--snake-column': snakeColumn, '--snake-row': snakeRow + 1 };
}
function coordinates(width: number, height: number, mobile: boolean, folded: boolean, gap: number) {
  const cols = mobile ? 6 : 13, rows = 6;
  const cellWidth = (width - (cols - 1) * gap) / cols, cellHeight = (height - (rows - 1) * gap - (folded ? 44 : 0)) / (folded ? 5 : rows);
  const cells = Array.from({ length: mobile ? 31 : 30 }, (_, i) => {
    const p = placement(mobile ? i - 1 : i), column = Number(p[mobile ? '--snake-column' : '--ring-column']), row = Number(p[mobile ? '--snake-row' : '--ring-row']);
    return { x: (column - 1) * (cellWidth + gap) + cellWidth / 2, y: (row - 1) * (cellHeight + gap) + (folded && row === 6 ? 44 : cellHeight) / 2 };
  });
  return { cells: mobile ? cells : [{ x: cells[0].x - cellWidth * .18, y: cells[0].y }, ...cells], cellWidth, cellHeight };
}
function stack(r: HunaoRacer, racers: HunaoRacer[]) {
  const group = racers.filter(x => !x.eliminated && x.pos === r.pos), index = group.findIndex(x => x.player === r.player);
  return { x: group.length > 1 ? index % 2 ? 9 : -9 : 0, y: index > 1 ? 4 : 0, visible: !r.eliminated && index >= 0 && index < 2 };
}
function labelSlot(r: HunaoRacer, racers: HunaoRacer[], cellWidth: number, cellHeight: number, figureHeight: number, mobile: boolean) {
  const group = racers.filter(x => !x.eliminated && x.pos === r.pos).sort((a, b) => a.player - b.player), index = group.findIndex(x => x.player === r.player);
  const size = group.length > 2 ? Math.max(10, Math.min(12, Math.floor((cellWidth - 4) / 3))) : 16;
  const start = !mobile && r.pos === 0;
  if (group.length < 2 || index < 0) return { x: Math.min(13, cellWidth / 2 - size / 2), y: start ? -12 : -figureHeight / 2 + 5, size };
  const columns = Math.min(group.length, 3, Math.max(1, Math.floor((cellWidth + 2) / (size + 2)))), row = Math.floor(index / columns), column = index % columns;
  const rowCount = Math.min(columns, group.length - row * columns);
  return { x: (column - (rowCount - 1) / 2) * (size + 2), y: (start ? size / 2 - 20 : -cellHeight / 2) + row * (size + 2), size };
}
const placements = Array.from({ length: 31 }, (_, index) => placement(index - 1));
const TrackTile = memo(function TrackTile({ position, wild, count, color, enabled, onTile }: { position: number; wild: boolean; count: number; color?: string; enabled: boolean; onTile: (position: number) => void }) {
  const tile = wild ? wildTiles[position] : undefined;
  return <button className="hn-track-tile" style={{ ...placements[position], '--tile-player-color': color } as CSSProperties} data-kind={tile?.kind} data-position={position} data-active={!!color || undefined} aria-label={`${position === 30 ? '终点' : `${position} 格`}${tile ? ` · ${tile.kind === 'star' ? '星格' : tile.kind === 'trip' ? '绊倒' : `移动 ${tile.value} 格`}` : ''} · ${count} 名选手`} disabled={!enabled} onClick={() => onTile(position)}>
    {position !== 30 && <span className="hn-tile-number">{position}</span>}{tile && <span className="hn-tile-effect">{tile.kind === 'star' ? <Star size={11} /> : tile.kind === 'trip' ? '倒' : `${tile.value > 0 ? '+' : ''}${tile.value}`}</span>}
  </button>;
});
export function Track({ race, racers = race.racers, cue, duration = 0, reduced = true, players = {}, order = [], fast = false, onFast, onSkip, onTile, legend, status, onScores }: {
  race: HunaoRace; racers?: HunaoRacer[]; cue?: RaceCue; duration?: number; reduced?: boolean;
  players?: Record<string, RoomPlayer>; order?: string[]; fast?: boolean; onFast?: () => void; onSkip?: () => void; onTile?: (position: number) => void;
  legend?: ReactNode; status?: string; onScores?: () => void;
}) {
  const { ref, size } = useGameElementSize<HTMLDivElement>(), runnerRefs = useRef(new Map<number, HTMLDivElement>()), effects = useHunaoEffects();
  const { ref: stageRef, size: stageSize } = useGameElementSize<HTMLElement>();
  const viewport = useGameViewport();
  const onTileRef = useRef(onTile); onTileRef.current = onTile;
  const openTile = useCallback((position: number) => onTileRef.current?.(position), []);
  const startZone = useRef<HTMLSpanElement>(null), [start, setStart] = useState<{ x: number; y: number }>();
  const width = size?.width ?? 360, height = size?.height ?? 350, mobile = window.matchMedia('(max-width:767px)').matches;
  const columns = mobile ? 6 : 13, rows = 6, inset = 10;
  const minimumGridHeight = rows * 24 + (rows - 1) * 4 + inset;
  const metrics = mobileTrackMetrics(stageSize?.width ?? viewport.width - 28, viewport.height, !!legend);
  const folded = mobile && metrics.folded;
  const caption = mobile && !folded;
  const surfacePadding = metrics.padding, surfaceInset = 2 * surfacePadding + 2;
  const mobileReserve = (folded ? 0 : 50) + surfaceInset + (caption ? 24 : 0) + (legend ? 44 : 0) + (caption ? 4 : 0) + (legend ? 4 : 0);
  const availableHeight = stageSize ? stageSize.height - (mobile ? mobileReserve : 44) : 350;
  const availableWidth = stageSize ? stageSize.width - (mobile ? surfaceInset : 0) : 360;
  const gridGap = mobile ? metrics.gap : 4;
  const stageGap = mobile ? folded ? 0 : 6 : stageSize ? Math.max(0, Math.min(8, stageSize.height - 44 - minimumGridHeight)) : 8;
  const cellSize = mobile ? metrics.cell : stageSize ? Math.max(24, Math.min((availableWidth - inset - (columns - 1) * gridGap) / columns, (availableHeight - stageGap - inset - (rows - 1) * gridGap) / rows)) : undefined;
  const coordinateGrid = useMemo(() => coordinates(width, height, mobile, folded, gridGap), [width, height, mobile, folded, gridGap]);
  const { cellWidth, cellHeight } = coordinateGrid, previous = cue?.previous ?? racers;
  useLayoutEffect(() => {
    if (!ref.current || !startZone.current) return;
    const grid = ref.current.getBoundingClientRect(), zone = startZone.current.getBoundingClientRect(), css = getComputedStyle(ref.current);
    const x = zone.left + zone.width / 2 - grid.left - parseFloat(css.borderLeftWidth) - parseFloat(css.paddingLeft);
    const y = zone.top + zone.height / 2 - grid.top - parseFloat(css.borderTopWidth) - parseFloat(css.paddingTop);
    setStart(before => before?.x === x && before.y === y ? before : { x, y });
  }, [ref, size?.width, size?.height, mobile]);
  const cells = useMemo(() => start ? [start, ...coordinateGrid.cells.slice(1)] : coordinateGrid.cells, [start, coordinateGrid]);
  const figureWidth = Math.max(20, Math.min(mobile ? 38 : 44, cellWidth * (mobile ? .88 : .7), cellHeight * (mobile ? .88 : .76))), figureHeight = figureWidth * (mobile ? 47 / 42 : 1.23);
  const moveDuration = Math.max(.08, (duration - 70) / 1000), teleport = cue?.event?.motion === 'warp', push = cue?.event?.motion === 'push';
  const moving = racers.filter(r => r.pos !== (previous.find(p => p.player === r.player)?.pos ?? r.pos));
  useEffect(() => { if (ref.current) effects.prepare(ref.current); }, [effects, ref]);
  useEffect(() => {
    if (!cue?.event || reduced) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (const r of racers) {
      const before = cue.previous.find(p => p.player === r.player), element = runnerRefs.current.get(r.player);
      if (!before || !element) continue;
      if (r.pos !== before.pos) {
        if (teleport) { effects.burst({ element, kind: 'power', color: '#b399d5' }); timers.push(setTimeout(() => effects.burst({ element, kind: 'power', color: '#b399d5' }), duration * .7)); }
        else if (push) effects.burst({ element, kind: 'power', color: '#e8a486' });
        else if (ref.current) {
          const route = runnerPath(cue, r.player, before.pos, r.pos), origin = stack(before, cue.previous), target = stack(r, racers);
          effects.trail({ element, kind: [r.id, r.borrowed, r.copiedPower].includes('rocket_scientist') ? 'rocket' : 'dust', duration: Math.max(80, duration - 70), path: { anchor: ref.current, points: route.map((n, i) => ({ x: 5 + cells[n].x + (i === 0 ? origin.x : i === route.length - 1 ? target.x : 0), y: 5 + cells[n].y + (i === 0 ? origin.y : i === route.length - 1 ? target.y : 0) })) } });
        }
      }
      if (r.points !== before.points) effects.burst({ element, kind: 'score', count: 26 });
      if (r.eliminated && !before.eliminated) effects.burst({ element, kind: 'power', color: '#b792b9' });
    }
    const source = racers.find(r => r.player === cue.event?.actor), element = source && runnerRefs.current.get(source.player);
    if (element && cue.event.kind === 'finish') effects.burst({ element, kind: 'finish', count: mobile ? 75 : 130 });
    else if (element && (cue.event.kind === 'power' || cue.event.kind === 'track')) effects.burst({ element, kind: 'power', color: cue.event.kind === 'track' ? '#b9c95d' : '#b399d5' });
    return () => timers.forEach(clearTimeout);
  }, [cue, reduced, duration, effects, mobile, racers, teleport, push, cells, ref]);
  const name = (index: number) => players[order[index]]?.displayName ?? `玩家 ${index + 1}`;
  const originLabel = `起点 · ${racers.filter(r => r.pos === 0 && !r.eliminated).length} 名选手`;
  const controls = <header className={mobile ? 'hn-track-heading' : undefined}>{!mobile && <button className="hn-start-position" aria-label={originLabel} onClick={() => onTile?.(0)} disabled={!onTile}><Flag size={16} /><span>起点</span><span className="hn-start-zone" ref={startZone} aria-hidden="true" /></button>}{mobile ? <div className="hn-track-title"><span>{folded ? race.wild ? '狂野' : '温和' : race.wild ? '狂野赛道' : '温和赛道'}</span><strong>{race.wild ? 'Wild Wilds' : 'Mild Mile'}<small>第 {race.lap + 1} / 4 场</small></strong></div> : <span>{race.wild ? '狂野赛道' : '温和赛道'}</span>}{onFast && <div className="hn-playback-controls"><button aria-label={fast ? '恢复正常动画速度' : '加速动画'} aria-pressed={fast} onClick={onFast}><FastForward size={18} /></button><button aria-label="跳过动画" disabled={!cue} onClick={onSkip}><SkipForward size={18} /></button>{onScores && !folded && <button aria-label="本场积分" onClick={onScores}><Trophy size={18} /></button>}</div>}</header>;
  const road = (mobile ? cells : cells.slice(1)).map((point, index) => `${index ? 'L' : 'M'}${point.x},${point.y}`).join(' ');
  const prototypeCell = mobile ? 46 : 52, prototypeStep = mobile ? 57 : 60;
  const roadScale = (Math.min(cellWidth, cellHeight) + gridGap) / prototypeStep;
  const grid = <div className="hn-track-grid" ref={ref} style={cellSize === undefined ? undefined : { width: cellSize * columns + (columns - 1) * gridGap + inset, height: cellSize * (folded ? 5 : rows) + (folded ? 44 : 0) + (rows - 1) * gridGap + inset, gap: gridGap, gridTemplateRows: folded ? 'repeat(5, minmax(0, 1fr)) 44px' : undefined, flex: 'none', alignSelf: 'center', '--hn-track-cell': `${cellSize}px` } as CSSProperties}>
      <svg className="hn-track-road" viewBox={`0 0 ${width} ${height}`} aria-hidden="true"><path d={road} fill="none" stroke={race.wild ? '#baaad1' : '#c7d698'} strokeWidth={(prototypeCell + 13) * roadScale} strokeLinecap="round" strokeLinejoin="round" /><path d={road} fill="none" stroke="#ffffff88" strokeWidth={(prototypeCell + 7) * roadScale} strokeLinecap="round" strokeLinejoin="round" /></svg>
      <div className="hn-track-center"><img src={hero} alt="" /><p>怪队友俱乐部</p><span>WEIRD TEAM, GREAT RACE</span></div>
      {mobile && <><button className="hn-track-start hn-start-position" style={placement(-1)} data-position="0" aria-label={originLabel} onClick={() => onTile?.(0)} disabled={!onTile}><span className="hn-start-label">{racers.some(r => r.pos === 0 && !r.eliminated) ? '' : 'START'}</span><span className="hn-start-zone" ref={startZone} aria-hidden="true" /></button><div className="hn-track-footer">{folded ? controls : <><b>{race.wild ? 'WILD WILDS' : 'MILD MILE'}</b><span>全局赛道 · 点击格子查看选手</span></>}</div></>}
      {Array.from({ length: 30 }, (_, index) => {
        const position = index + 1, occupied = racers.filter(r => r.pos === position && !r.eliminated);
        const current = occupied.find(r => r.player === (cue?.event?.actor ?? race.turn) && !r.rank);
        return <TrackTile key={position} position={position} wild={race.wild} count={occupied.length} color={current && playerColor(current.player)} enabled={!!onTile} onTile={openTile} />;
      })}
      <div className="hn-runner-layer" aria-label="选手位置">
        <svg className="hn-route-layer" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">{!reduced && !teleport && !push && moving.map(r => {
          const before = previous.find(p => p.player === r.player)!, route = runnerPath(cue, r.player, before.pos, r.pos);
          return <motion.path key={`${cue?.id}:${r.player}`} d={route.map((n, i) => `${i ? 'L' : 'M'}${cells[n].x},${cells[n].y}`).join(' ')} fill="none" stroke={r.id === 'rocket_scientist' ? '#eb9957' : playerColor(r.player)} strokeWidth={mobile ? 4 : 6} strokeLinecap="round" initial={{ pathLength: 0, opacity: .65 }} animate={{ pathLength: 1, opacity: [0, .65, .1] }} transition={{ duration: moveDuration, ease: 'linear' }} />;
        })}</svg>
        {racers.map(r => {
          const before = previous.find(p => p.player === r.player) ?? r, target = stack(r, racers), origin = stack(before, previous), changed = r.pos !== before.pos;
          const route = runnerPath(cue, r.player, before.pos, r.pos), xs = route.map((n, i) => cells[n].x + (i === 0 ? origin.x : i === route.length - 1 ? target.x : 0) - figureWidth / 2), ys = route.map((n, i) => cells[n].y + (i === 0 ? origin.y : i === route.length - 1 ? target.y : 0) - figureHeight / 2);
          const x = reduced || !changed ? cells[r.pos].x + target.x - figureWidth / 2 : teleport ? [xs[0], xs[0], xs.at(-1)!, xs.at(-1)!] : xs;
          const y = reduced || !changed ? cells[r.pos].y + target.y - figureHeight / 2 : teleport ? [ys[0], ys[0], ys.at(-1)!, ys.at(-1)!] : ys;
          const delta = r.points - before.points, active = r.player === (cue?.event?.actor ?? race.turn);
          return <motion.div className="hn-runner" key={r.player} ref={node => { if (node) runnerRefs.current.set(r.player, node); else runnerRefs.current.delete(r.player); }} data-runner={r.player} data-character={r.id} data-position={r.pos} data-tripped={r.tripped} data-current={active || undefined}
            role="img" aria-label={`${name(r.player)} · ${athlete(r.id)?.name} · ${r.eliminated ? '已淘汰' : r.pos === 0 ? '起点' : `${r.pos}格`}${r.tripped ? ' · 已绊倒' : ''}`} style={{ width: figureWidth, height: figureHeight, '--player-color': playerColor(r.player) } as CSSProperties}
            initial={false} animate={{ x, y, opacity: r.eliminated ? before.eliminated ? 0 : [1, .7, 0] : teleport && changed ? [1, 0, 0, target.visible ? 1 : 0] : target.visible ? 1 : changed ? [1, 1, 0] : 0 }}
            transition={{ duration: reduced ? 0 : changed ? moveDuration : .18, ease: 'linear', ...(teleport && changed ? { times: [0, .32, .34, 1] } : {}) }}>
            <span className="hn-runner-shadow" /><motion.img className="hn-runner-figure" src={athleteArt(r.id)} alt="" animate={{ rotate: r.tripped ? 68 : 0, y: changed && !reduced && !teleport ? [0, -6, 0, -4, 0] : 0 }} transition={{ rotate: { duration: reduced ? 0 : .3 }, y: { duration: reduced ? 0 : moveDuration } }} />
            {delta !== 0 && <motion.span className="hn-score-pop" key={`${cue?.id}:score`} initial={{ opacity: 0, y: 0 }} animate={{ opacity: 1, y: reduced ? -18 : -25 }} transition={{ duration: reduced ? 0 : .4 }}>{delta > 0 ? '+' : ''}{delta}</motion.span>}
          </motion.div>;
        })}
        {cells.map((point, position) => { const total = racers.filter(r => !r.eliminated && r.pos === position).length; return total > 2 ? <span className="hn-stack-count" key={position} style={{ left: point.x + 11, top: point.y + (position === 0 ? 4 : 11) }}>+{total - 2}</span> : null; })}
      </div>
      <div className="hn-player-labels" aria-hidden="true">{racers.map(r => {
        const before = previous.find(p => p.player === r.player) ?? r, origin = labelSlot(before, previous, cellWidth, cellHeight, figureHeight, mobile), target = labelSlot(r, racers, cellWidth, cellHeight, figureHeight, mobile), solo = { x: Math.min(13, cellWidth / 2 - 8), y: -figureHeight / 2 + 5 }, changed = r.pos !== before.pos;
        const route = runnerPath(cue, r.player, before.pos, r.pos), xs = route.map((n, i) => cells[n].x + (i === 0 ? origin.x : i === route.length - 1 ? target.x : solo.x)), ys = route.map((n, i) => cells[n].y + (i === 0 ? origin.y : i === route.length - 1 ? target.y : solo.y));
        const x = reduced || !changed ? cells[r.pos].x + target.x : teleport ? [xs[0], xs[0], xs.at(-1)!, xs.at(-1)!] : xs;
        const y = reduced || !changed ? cells[r.pos].y + target.y : teleport ? [ys[0], ys[0], ys.at(-1)!, ys.at(-1)!] : ys;
        return <motion.div className="hn-player-label" key={r.player} data-player-label={r.player} data-position={r.pos} style={{ '--player-color': playerColor(r.player) } as CSSProperties} initial={false} animate={{ x, y, opacity: r.eliminated ? before.eliminated ? 0 : [1, .7, 0] : teleport && changed ? [1, 0, 0, 1] : 1 }} transition={{ duration: reduced ? 0 : changed ? moveDuration : .18, ease: 'linear', ...(teleport && changed ? { times: [0, .32, .34, 1] } : {}) }}><span className="hn-runner-badge" style={{ width: target.size, height: target.size, left: -target.size / 2, top: -target.size / 2, fontSize: target.size >= 16 ? 10 : 9 }}>{r.player + 1}</span></motion.div>;
      })}</div>
      {cue?.dice.length ? <DiceStage key={`dice:${cue.id}`} cue={cue} duration={duration} players={players} order={order} reduced={reduced} /> : null}
      {cue?.event && !reduced && <EventSpotlight key={`spotlight:${cue.id}`} cue={cue} />}
    </div>;
  const turnText = cue?.kind === 'intro' ? '选手亮相中' : cue?.dice.length ? '骰子滚动中' : cue?.event ? '能力与移动结算中' : status ?? (race.done ? '本场比赛已结束' : `轮到${name(race.pending?.actor ?? race.turn)}`);
  return <>{!mobile && legend}<section className="hn-track" ref={stageRef} style={{ gap: stageGap }} aria-label="完整竞速赛道" data-hunao-track data-controls-folded={folded || undefined} data-cell-density={cellSize && cellSize < 36 ? 'compact' : 'normal'} data-presenting={cue?.event?.serial} data-motion={cue?.event?.motion}>
    {!folded && controls}
    {mobile ? <div className="hn-track-surface" data-wild={race.wild || undefined} style={{ padding: surfacePadding }}>
      {caption && <div className="hn-track-caption"><span title={turnText}><i />{turnText}</span><span className="hn-race-prizes"><span><Trophy size={12} />{3 + race.lap} 分</span><span>银章 {1 + race.lap} 分</span></span></div>}
      <div className="hn-track-grid-slot">{grid}</div>
      {legend && <div className="hn-track-legend" aria-label="赛道玩家图例">{legend}</div>}
    </div> : grid}
  </section></>;
}
