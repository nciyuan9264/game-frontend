import { useRef, type CSSProperties } from 'react';
import { ChevronRight } from 'lucide-react';
import type { AzulAction, AzulWallMove } from '@/api/generated/game-platform';
import { Tile } from '../Artwork';
import { colorNames, penalties, wallColor, wallColumn, type Board, type MoveOption } from '../../model/types';
import { MotionNumber, useWallEntrance, type TakePhase } from '../PlayMotion';

export function PlayerBoard({ board, name, selection, moves = [], onRow, legalRows, labels = false, observedAction, playerID, motionMoves, takePhase, floorStart, compact = false }: { board: Board; name: string; selection?: MoveOption; moves?: AzulWallMove[]; onRow?: (row: number) => void; legalRows?: number[]; labels?: boolean; observedAction?: AzulAction; playerID?: string; motionMoves?: AzulWallMove[]; takePhase?: TakePhase; floorStart?: number; compact?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useWallEntrance(ref, playerID, motionMoves ?? moves);
  const previewFloor = [...board.floor, ...(selection?.first ? [5] : []), ...Array<number>(selection?.overflow ?? 0).fill(selection?.color ?? 0)].slice(0, 7);
  const beforePlacement = takePhase === 'preparing' || takePhase === 'selected';
  return <section className="az-player-board" ref={ref} data-azul-board-player={playerID} data-game-match-surface={!compact || undefined} aria-label={`${name}的花纹行与墙面`}>
    {!compact && <header><div><small>STANDARD COLOURED WALL</small><h2>{name}的作品</h2></div><strong><MotionNumber value={board.score} identity={playerID ?? name} /><small> 分</small></strong></header>}
    <div className="az-board-labels"><span>{compact ? '花纹行' : '花纹行 · 填满才上墙'}</span><span>{compact ? '墙面' : '墙面 · 相邻就连分'}</span></div>
    {board.lines.map((line, row) => {
      const picked = selection?.row === row;
      return <div className={`az-board-row ${picked ? 'az-board-row-selected' : ''} ${observedAction?.row === row ? 'az-board-row-observed' : ''}`} key={row}>
        <button type="button" className={`az-pattern-row ${onRow && legalRows?.includes(row) ? "az-pattern-eligible" : ""}`} data-azul-pattern-row={row} style={{ '--az-pattern-count': row + 1 } as CSSProperties} aria-label={`放入第 ${row + 1} 行`} aria-pressed={picked} disabled={!onRow || !legalRows?.includes(row)} onClick={() => onRow?.(row)}>
          <b>{row + 1}</b><span>{Array.from({ length: row + 1 }, (_, index) => {
            const full = index >= row + 1 - line.count;
            const ghost = picked && !full && index >= row + 1 - line.count - selection.placed;
            const recent = observedAction?.row === row && full && index < row + 1 - line.count + observedAction.placed;
            const staged = recent && takePhase && takePhase !== 'landed';
            return <Tile key={index} color={full ? line.color : selection?.color} blank={!full && !ghost || !!staged && beforePlacement} ghost={ghost} label={labels} recent={recent && !beforePlacement} arriving={!!staged && takePhase === 'placing'} />;
          })}</span>
        </button><ChevronRight size={15} /><div className="az-wall-row">{board.wall[row].map((full, col) => {
          const pending = picked && selection.complete && wallColumn(row, selection.color) === col;
          const move = moves.find(value => value.row === row && value.col === col);
          return <span className={`az-wall-cell ${pending || move ? 'az-wall-highlight' : ''}`} data-azul-wall-cell={`${row}-${col}`} key={col} title={`第 ${row + 1} 行第 ${col + 1} 列，${colorNames[wallColor(row, col)]}${full ? '，已上墙' : '，待铺设'}`}>
            <Tile color={wallColor(row, col)} ghost={!full} label={labels} />{(pending || move) && <b>+{move?.points ?? selection?.points}</b>}
          </span>;
        })}</div>
      </div>;
    })}
    <div className="az-floor-heading"><b>地板行</b><div className="az-floor-notes" role="status" aria-live="polite">
      <span className={`az-floor-note ${selection && selection.overflow > 0 ? 'az-floor-risk' : ''}`}>{selection ? selection.overflow > 0 ? `溢出 ${selection.overflow} 块` : '无溢出' : '最多扣 14 分'}</span>
      {selection?.first && <span title="先手标记占一格地板，下一轮由你先选">下轮先手</span>}
    </div></div>
    <button type="button" className={`az-floor ${selection?.row === -1 ? 'az-floor-selected' : ''} ${observedAction && (observedAction.row < 0 || observedAction.overflow > 0) ? 'az-floor-observed' : ''}`} disabled={!onRow} aria-label="全部放入地板行" aria-pressed={selection?.row === -1} onClick={() => onRow?.(-1)}>
      {penalties.map((cost, index) => {
        const staged = takePhase && takePhase !== 'landed' && floorStart != null && index >= floorStart && index < board.floor.length;
        return <span key={index} className={compact ? 'az-floor-slot' : undefined} data-filled={compact && previewFloor[index] !== undefined && !staged || undefined}>
          {!compact && <small>−{cost}</small>}<Tile color={previewFloor[index]} blank={previewFloor[index] === undefined || !!staged && beforePlacement} first={previewFloor[index] === 5 && !(staged && beforePlacement)} ghost={index >= board.floor.length && previewFloor[index] !== undefined} label={labels} arriving={!!staged && takePhase === 'placing'} />{compact && <small className="az-floor-cost">−{cost}</small>}</span>;
      })}
    </button>
  </section>;
}
