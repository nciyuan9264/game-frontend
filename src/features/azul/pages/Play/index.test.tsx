import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AzulSession } from '../../hooks/useAzulSession';
import type { GameSnapshot } from '../../model/session';
import { emptyBoard } from '../../model/types';
import { Play } from '.';

vi.mock('@/features/game-core/hooks/useMobileViewport', () => ({ useMobileViewport: () => ({ isMobile: true }) }));

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) { this.setAttribute('open', ''); });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) { this.removeAttribute('open'); });
  HTMLElement.prototype.scrollIntoView = vi.fn();
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

function snapshot(): GameSnapshot {
  return {
    type: 'ROOM_SYNC', roomID: 'azul-room', matchID: 'match', seq: 1, playerId: 'me', ownerID: 'me',
    playerData: { me: emptyBoard(), other: emptyBoard() },
    roomData: {
      gameStatus: 'drafting', currentPlayer: 'me', nextStarter: 'me', round: 1, turnNumber: 1,
      turnDeadline: '2026-12-24T12:00:30Z', playerOrder: ['me', 'other'],
      players: { me: { playerID: 'me', displayName: '我', online: true }, other: { playerID: 'other', displayName: '同桌', online: true } },
      factories: [[0, 0, 1, 2], [0, 1, 2, 3], [1, 2, 3, 4], [0, 1, 3, 4], [1, 2, 3, 4]],
      center: [1], firstAvailable: true, bagCount: 79, activityLog: [], roundResults: {},
      legalMoves: [0, 1, 2, 3, 4].map(row => ({ source: -1, color: 1, row, count: 1, placed: 1, first: true, penalty: 1, overflow: 0, points: 1 })),
    },
  } as unknown as GameSnapshot;
}

function props(data = snapshot()) {
  return { data, session: { connection: { status: 'connected' }, submit: vi.fn() } as unknown as AzulSession,
    onLeave: vi.fn(), onStartNextMatch: vi.fn(), startNextMatchPending: false };
}

describe('Azul play controls', () => {
  it('shows the timed player countdown and uses a direct instruction without a forced line break', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-24T12:00:00Z'));
    const input = props();
    const { container, rerender } = render(<Play {...input} />);
    const topbar = container.querySelector('[data-game-mobile-topbar]') as HTMLElement;
    expect(within(topbar).getByRole('timer').textContent).toBe('00:30');
    expect(topbar.textContent).not.toContain('轮到你');
    const dock = container.querySelector('[data-game-board-actions]') as HTMLElement;
    expect(within(dock).queryByRole('heading')).toBeNull();
    expect(within(dock).getByRole('button', { name: '先选择一组花砖' })).toBeTruthy();
    input.data.roomData.currentPlayer = 'other';
    rerender(<Play {...input} />);
    expect(within(topbar).getByRole('timer')).toBeTruthy();
  });

  it('returns from a central selection to the supplies and clears the unconfirmed row without sending a command', () => {
    const input = props();
    const { container } = render(<Play {...input} />);
    fireEvent.click(screen.getByRole('button', { name: '查看中央区' }));
    fireEvent.click(screen.getByRole('button', { name: '中央区 拿黄砖' }));
    fireEvent.click(screen.getByRole('button', { name: '放入第 3 行' }));
    const dock = within(container.querySelector('[data-game-board-actions]') as HTMLElement);
    expect((dock.getByRole('button', { name: '确认拿砖 · 第 3 行' }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: '重选花砖' }));
    expect(screen.getByRole('region', { name: '公共花砖来源' })).toBeTruthy();
    expect(dock.queryByRole('button', { name: '重选花砖' })).toBeNull();
    expect((dock.getByRole('button', { name: '先选择一组花砖' }) as HTMLButtonElement).disabled).toBe(true);
    expect(input.session.submit).not.toHaveBeenCalled();
  });

  it('keeps the step guide open during authoritative updates and returns to the game from its final step', () => {
    const input = props();
    const { rerender } = render(<Play {...input} />);
    fireEvent.click(screen.getByRole('button', { name: '玩法说明' }));
    const dialog = within(screen.getByRole('dialog', { name: '对局玩法' }));
    expect(dialog.getByRole('heading', { name: '拿走全部同色花砖' })).toBeTruthy();
    fireEvent.click(dialog.getByRole('button', { name: '下一步' }));
    expect(dialog.getByRole('heading', { name: '只放进一条花纹行' })).toBeTruthy();
    input.data = { ...input.data, seq: 2, roomData: { ...input.data.roomData, currentPlayer: 'other' } };
    rerender(<Play {...input} />);
    expect(screen.getByRole('dialog', { name: '对局玩法' })).toBeTruthy();
    fireEvent.click(dialog.getByRole('tab', { name: '终局' }));
    expect(dialog.getByText('每条完整横行 +2，竖列 +7，同色五砖 +10。')).toBeTruthy();
    fireEvent.click(dialog.getByRole('button', { name: '回到对局' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(input.session.submit).not.toHaveBeenCalled();
  });
});
