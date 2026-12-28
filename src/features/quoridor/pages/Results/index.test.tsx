import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import states from '@/features/dev-preview/game-ui-states.json';
import { parseServerMessage, type GameSnapshot } from '../../model/session';
import { Results } from '.';

afterEach(cleanup);

function finalSnapshot() {
  const fixture = states.quoridor.find(state => state.key === 'end')!;
  const message = structuredClone(fixture.view);
  message.view.quoridor.visibility = 'public';
  return parseServerMessage(JSON.stringify(message)) as GameSnapshot;
}

describe('Quoridor quiet settlement', () => {
  it('shows the authoritative winner first and preserves the actual final statistics', () => {
    const data = finalSnapshot();
    const { container } = render(<Results data={data} onViewBoard={vi.fn()} />);
    const rows = container.querySelectorAll('[data-result-winner]');
    expect(rows).toHaveLength(2);
    expect(rows[0].getAttribute('data-result-winner')).toBe('true');
    expect(rows[1].getAttribute('data-result-winner')).toBe('false');
    expect(rows[1].textContent).toContain('你');
    expect(screen.getByText('抵达目标行')).toBeTruthy();
    expect(screen.getByText('67')).toBeTruthy();
    expect(screen.getByText('20')).toBeTruthy();
    expect(screen.getByText('0')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: '分享战绩' })).toHaveLength(1);
  });

  it('reflects resignation and keeps the restart action disabled while pending or waiting for the owner', () => {
    const data = finalSnapshot();
    data.result!.reason = '南方认输，北方获胜。';
    const onRestart = vi.fn();
    const { rerender } = render(<Results data={data} onViewBoard={vi.fn()}
      onRestart={onRestart} restarting />);
    expect(screen.getByText('认输结束')).toBeTruthy();
    const pending = screen.getByRole<HTMLButtonElement>('button', { name: '再来一局' });
    expect(pending.disabled).toBe(true);
    expect(pending.getAttribute('aria-busy')).toBe('true');
    fireEvent.click(pending);
    expect(onRestart).not.toHaveBeenCalled();
    data.ownerID = 'someone-else';
    rerender(<Results data={data} onViewBoard={vi.fn()} onRestart={onRestart} />);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: '等待房主再来一局' }).disabled).toBe(true);
  });

  it('only returns to the replay board in read-only settlement', () => {
    const onViewBoard = vi.fn();
    render(<Results data={finalSnapshot()} readOnly onViewBoard={onViewBoard} />);
    expect(screen.queryByRole('button', { name: '分享战绩' })).toBeNull();
    expect(screen.queryByRole('button', { name: '再来一局' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '回到回放棋盘' }));
    expect(onViewBoard).toHaveBeenCalledOnce();
  });
});
