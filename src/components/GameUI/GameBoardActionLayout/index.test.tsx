import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GameActionPanel, GameBoardActionLayout } from './index';
function StatefulBoard() { const [zoom, setZoom] = useState(1); return <button onClick={() => setZoom(value => value + 1)}>地图缩放 {zoom}</button>; }
describe('stable board/action slots', () => {
  it('declares a desktop sidebar while keeping a static mobile action budget', () => {
    const view=render(<GameBoardActionLayout variant="sidebar" actionBudget={{normal:232,compact:128}} label="牌阵与行动" board={<div>牌阵</div>} actions={<GameActionPanel name="details" label="行动" primary={<button>确认</button>}>费用</GameActionPanel>} />);
    const layout=view.container.querySelector<HTMLElement>('[data-game-board-action-layout]')!;
    expect(layout.getAttribute('data-game-board-action-variant')).toBe('sidebar');
    expect(layout.style.getPropertyValue('--game-board-action-normal')).toBe('232px');
    expect(layout.style.getPropertyValue('--game-board-action-compact')).toBe('128px');
  });
  it('preserves board state and its primary control across phase content updates', () => {
    const stage = (phase: string) => <GameBoardActionLayout label="游戏舞台" board={<StatefulBoard />} actions={<GameActionPanel name="current-action" label="当前操作" primary={<button>确认操作</button>}>{phase}</GameActionPanel>} />;
    const view = render(stage('选择村庄'));
    fireEvent.click(screen.getByRole('button', { name: '地图缩放 1' }));
    const board = screen.getByRole('button', { name: '地图缩放 2' }), primary = screen.getByRole('button', { name: '确认操作' });
    view.rerender(stage('等待对手'));
    expect(screen.getByRole('button', { name: '地图缩放 2' })).toBe(board);
    expect(screen.getByRole('button', { name: '确认操作' })).toBe(primary);
    expect(primary.closest('[data-game-scroll-region]')).toBeNull();
    expect(screen.getByRole('region', { name: '当前操作' }).textContent).toContain('等待对手');
  });
});
