import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GameProfilePage, GameRankingsPage } from '.';

afterEach(cleanup);

describe('shared public page callbacks', () => {
  it('keeps loaded history and exposes retry without showing transport errors', () => {
    const retry = vi.fn();
    render(<MemoryRouter><GameProfilePage avatar={<span>头像</span>} eyebrow="玩家"
      name="阿鹿" playerID="p-1" stats={[]} historyTitle="对局记录"
      historyItems={[{ id: '1', title: '房间 1', detail: '已结束', href: '/game/yahtzee/replay/1' }]}
      historyError="HTTP 503 internal stack" onHistoryRetry={retry} onLogout={vi.fn()} /></MemoryRouter>);
    expect(screen.getByRole('link', { name: '房间 1 已结束' })).toBeTruthy();
    expect(screen.queryByText('HTTP 503 internal stack')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '重新加载记录' }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it('passes the actual normalized ranking entry to the domain detail callback', () => {
    const select = vi.fn();
    const entry = { id: 'p-1', displayName: '阿鹿', totalGames: 4, metric: '50%', metricLabel: '胜率' };
    render(<GameRankingsPage eyebrow="排行" title="排行榜" description="真实战绩"
      modes={[{ value: 'wins', label: '战绩榜' }]} mode="wins" onModeChange={vi.fn()}
      entries={[entry]} renderAvatar={() => <span>头像</span>} onEntrySelect={select} />);
    fireEvent.click(screen.getByRole('button', { name: '查看 阿鹿 的战绩' }));
    expect(select).toHaveBeenCalledWith(entry);
  });
});
