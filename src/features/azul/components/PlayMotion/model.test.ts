import { describe, expect, it } from 'vitest';
import { connectionCells } from './model';

describe('Azul wall motion geometry', () => {
  it('connects only the tiles present at each server-reported wall placement', () => {
    const wall = Array.from({ length: 5 }, () => Array<boolean>(5).fill(false));
    wall[0][0] = true;
    const moves = [{ row: 1, col: 1, color: 0, points: 2, horizontal: 1, vertical: 2 }, { row: 0, col: 1, color: 1, points: 2, horizontal: 2, vertical: 1 }];
    const result = connectionCells(wall, moves);
    expect(result[0].move.row).toBe(0);
    expect(result[0].lines).toEqual([[{ row: 0, col: 0 }, { row: 0, col: 1 }]]);
    expect(result[1].lines).toEqual([[{ row: 0, col: 1 }, { row: 1, col: 1 }]]);
    expect(wall[0][1]).toBe(false);
    expect(wall[1][1]).toBe(false);
  });
});
