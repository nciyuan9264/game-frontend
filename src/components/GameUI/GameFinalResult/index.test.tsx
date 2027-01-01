import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  GameFinalResult,
  GameFinalResultActions,
  GameFinalResultStandings,
} from '.';

afterEach(cleanup);

describe('GameFinalResult', () => {
  it('keeps a result back action separate from the reading and footer actions', () => {
    const onBack = vi.fn();
    const { container } = render(<GameFinalResult presentation="standard" mobileInset="self" heading="本场结算" onBack={onBack} hero="Hero" standings="Standings" actions={<button>下一场</button>} />);
    fireEvent.click(screen.getByRole('button', { name: '返回游戏大厅' }));
    expect(onBack).toHaveBeenCalledOnce();
    expect(container.querySelector('[data-game-scroll-region="final-result-body"]')?.querySelector('[data-game-final-result-actions]')).toBeNull();
  });
  it('renders zero, future rounds and total scores in distinct table columns', () => {
    render(<GameFinalResultStandings variant="table" title="本场名次与积分" columns={[{ id: 'first', label: '01', current: true }, { id: 'second', label: '02' }]} players={[{ id: 'one', name: '怪队友', rank: 1, value: 7, avatar: <span>头像</span>, self: true, scores: { first: 0 } }]} />);
    const table = screen.getByRole('table', { name: '本场名次与积分' });
    expect([...table.querySelectorAll('thead th')].map(n => n.textContent)).toEqual(['选手', '01', '02', '总分']);
    expect([...table.querySelectorAll('tbody td')].map(n => n.textContent)).toEqual(['0', '—', '7']);
  });
  it('renders the result regions in the shared order', () => {
    const { container } = render(<GameFinalResult
      mobileInset="self"
      hero={<h1>Hero</h1>}
      standings={<div>Standings</div>}
      summary={<div>Summary</div>}
      actions={<button type="button">Actions</button>}
      footerNote="Note"
    />);

    const root = container.querySelector('[data-game-final-result]');
    expect(root?.getAttribute('data-game-final-result-inset')).toBe('self');
    expect(Array.from(root?.children ?? []).map(element =>
      element.getAttributeNames().find(name =>
        name.startsWith('data-game-final-result')))).toEqual([
      'data-game-final-result-hero',
      'data-game-final-result-content',
      'data-game-final-result-actions',
      'data-game-final-result-note',
    ]);
    expect(root?.querySelector('[data-game-final-result-content]')?.children)
      .toHaveLength(2);
  });

  it('omits optional summary and note regions', () => {
    const { container } = render(<GameFinalResult
      mobileInset="host"
      hero="Hero"
      standings="Standings"
      actions="Actions"
    />);

    expect(container.querySelector('[data-game-final-result-summary]')).toBeNull();
    expect(container.querySelector('[data-game-final-result-note]')).toBeNull();
  });
});

describe('GameFinalResultActions', () => {
  it('runs the live owner actions in the shared order', () => {
    const onViewBoard = vi.fn();
    const onLeave = vi.fn();
    const onRestart = vi.fn();
    render(<GameFinalResultActions
      mode="live"
      share={{ gameType: 'splendor', matchID: 'match-1' }}
      onViewBoard={onViewBoard}
      viewBoardLabel="查看终局棋盘"
      onLeave={onLeave}
      canRestart
      onRestart={onRestart}
    />);

    const buttons = screen.getAllByRole('button');
    expect(buttons.map(button => button.textContent)).toEqual([
      '分享战绩',
      '查看终局棋盘',
      '回到大厅',
      '再来一局',
    ]);
    buttons.slice(1).forEach(button => fireEvent.click(button));
    expect(onViewBoard).toHaveBeenCalledTimes(1);
    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(onRestart).toHaveBeenCalledTimes(1);
  });

  it('shows a disabled waiting action for non-owners', () => {
    render(<GameFinalResultActions
      mode="live"
      share={{ gameType: 'splendor', matchID: 'match-1' }}
      onViewBoard={vi.fn()}
      viewBoardLabel="查看终局牌桌"
      onLeave={vi.fn()}
      canRestart={false}
    />);

    expect(screen.getByRole<HTMLButtonElement>('button', {
      name: '等待房主再来一局',
    }).disabled).toBe(true);
  });

  it('only returns to the board in replay mode', () => {
    render(<GameFinalResultActions
      mode="replay"
      onViewBoard={vi.fn()}
      viewBoardLabel="回到回放棋盘"
    />);

    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole<HTMLButtonElement>('button', {
      name: '回到回放棋盘',
    }).disabled).toBe(false);
  });
  it('keeps sharing in the header and the primary action first in quiet mode', () => {
    const onRestart = vi.fn();
    const { container } = render(<GameFinalResult
      variant="quiet" mobileInset="self" heading="对局结算"
      headerActions={<button type="button">分享战绩</button>}
      hero="Hero" standings="Standings" summary="Summary"
      actions={<GameFinalResultActions variant="quiet" mode="live"
        share={{ gameType: 'quoridor', matchID: 'match-1' }}
        onViewBoard={vi.fn()} viewBoardLabel="回看棋盘" onLeave={vi.fn()}
        canRestart onRestart={onRestart} />}
    />);

    const readingRegion = container.querySelector('[data-game-scroll-region="final-result-content"]');
    expect(readingRegion?.querySelector('[data-game-final-result-standings]')).not.toBeNull();
    expect(readingRegion?.querySelector('[data-game-final-result-actions]')).toBeNull();
    expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual([
      '分享战绩', '再来一局', '回看棋盘', '回到大厅',
    ]);
    fireEvent.click(screen.getByRole('button', { name: '再来一局' }));
    expect(onRestart).toHaveBeenCalledOnce();
  });
});
