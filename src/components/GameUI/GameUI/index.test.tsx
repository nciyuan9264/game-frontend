import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { gameCatalog } from '@/features/home/model/gameCatalog';
import { GameUIProvider } from '@/features/game-core/ui/context';
import { GameJoinRoomCard, GameLoadingState, GameLobbyHero, GameMatchTopbar, gameUIRegistry } from '.';
afterEach(cleanup);
describe('Gamebus shared UI', () => {
  it('registers exactly the real game catalog, with a unique game mark and explicit height priorities', () => {
    expect(Object.keys(gameUIRegistry).sort()).toEqual(gameCatalog.map(game => game.key).sort());
    expect(new Set(Object.values(gameUIRegistry).map(config => config.Mark)).size).toBe(gameCatalog.length);
    for (const config of Object.values(gameUIRegistry)) {
      expect(config.lobby.titleLines.length).toBeLessThanOrEqual(2);
      expect(config.play.heightPriority.essential).toContain('primary-action');
      expect(config.play.heightPriority.compact).not.toBe('');
    }
  });
  it('keeps create/share actions and registered copy in one hero', () => {
    const create = vi.fn(), share = vi.fn();
    render(<GameUIProvider config={gameUIRegistry.yahtzee}><GameLobbyHero onCreate={create} onShare={share} /></GameUIProvider>);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('好运要掷');
    fireEvent.click(screen.getByRole('button', { name: /创建房间/ })); fireEvent.click(screen.getByRole('button', { name: /分享游戏/ }));
    expect(create).toHaveBeenCalledOnce(); expect(share).toHaveBeenCalledOnce();
  });
  it('omits redundant join copy, guards blank/pending lookup and retains keyboard submit', () => {
    const lookup = vi.fn(); const { container, rerender } = render(<GameJoinRoomCard code="" onLookup={lookup} />);
    expect(screen.queryByText('输入完整房间号，找到朋友的桌。')).toBeNull();
    fireEvent.submit(container.querySelector('form')!); expect(lookup).not.toHaveBeenCalled();
    rerender(<GameJoinRoomCard code="ROOM-1" onLookup={lookup} pending />); fireEvent.submit(container.querySelector('form')!); expect(lookup).not.toHaveBeenCalled();
    rerender(<GameJoinRoomCard code="ROOM-1" onLookup={lookup} />); fireEvent.submit(container.querySelector('form')!); expect(lookup).toHaveBeenCalledOnce();
  });
  it('renders only configured actions, orders capabilities and invokes their real callbacks', () => {
    const rules = vi.fn(), history = vi.fn(), back = vi.fn(); const { container } = render(<GameMatchTopbar onBack={back} backLabel="离开牌桌" title="ROOM-1"
      actions={[{ id: 'history', label: '对局记录', onAction: history }, { id: 'rules', label: '玩法', onAction: rules }]} />);
    expect([...container.querySelectorAll('[data-game-match-capability]')].map(n => n.getAttribute('data-game-match-capability'))).toEqual(['rules', 'history']);
    expect(container.querySelector('[data-game-mobile-topbar-status]')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '玩法' })); fireEvent.click(screen.getByRole('button', { name: '对局记录' })); fireEvent.click(screen.getByRole('button', { name: '离开牌桌' }));
    expect(rules).toHaveBeenCalledOnce(); expect(history).toHaveBeenCalledOnce(); expect(back).toHaveBeenCalledOnce();
  });
  it('uses the requested game mark and theme on a standalone loading page', () => {
    const { container } = render(<GameLoadingState gameType="cantstop" fullScreen title="山路正在就绪" />);
    expect(container.querySelector('[data-game-loading="cantstop"]')).toBeTruthy(); expect(container.querySelector('svg')).toBeTruthy();
    expect((container.firstElementChild as HTMLElement).style.getPropertyValue('--game-ui-background')).toBe(gameUIRegistry.cantstop.theme.background);
    expect(screen.getByRole('status').getAttribute('aria-busy')).toBe('true');
  });
});
