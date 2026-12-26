import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameUIProvider } from '@/features/game-core/ui/context';
import { getGameUIConfig } from '@/features/game-core/ui/registry';
import { StandardGameRoomPageDialogs } from '../GameRoomPage';
import { GameRoomSettingsDialog, type GameRoomSettingsDialogProps } from '.';

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function close() { this.removeAttribute('open'); };
});
const writeText = vi.fn<(...args: [string]) => Promise<void>>();
beforeEach(() => {
  writeText.mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
});
afterEach(cleanup);

function dialog(props: Partial<GameRoomSettingsDialogProps> = {}) {
  return <GameUIProvider config={getGameUIConfig('acquire')}>
    <GameRoomSettingsDialog roomID="acquire_complete_room_number" visibility="public"
      enabled onVisibilityChange={() => true} onClose={() => {}} {...props} />
  </GameUIProvider>;
}

describe('instant room visibility settings', () => {
  it('does not expose settings to a non-owner through the shared room adapter', () => {
    const action = vi.fn(() => true);
    render(<StandardGameRoomPageDialogs panel="settings" data={{ roomID: 'room', ownerID: 'owner', playerID: 'guest',
      playerOrder: ['owner', 'guest'], maxPlayers: 2, visibility: 'public', players: {
        owner: { ai: false, ready: true, online: true }, guest: { ai: false, ready: false, online: true },
      } }} enabled getPlayerName={id => id} renderAvatar={() => null}
      settingsHint="规则固定" startFacts={[]} startHint="准备后开局" onUpdateVisibility={action}
      onCopyRoomID={() => {}} onCopyInviteURL={() => {}} onConfirmRemove={() => {}}
      onConfirmStart={() => {}} onClose={() => {}} />);
    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(action).not.toHaveBeenCalled();
  });
  it('submits the new value once, stays open and waits for an authoritative update', () => {
    const update = vi.fn(() => true), close = vi.fn();
    const { rerender } = render(dialog({ onVisibilityChange: update, onClose: close }));
    const control = screen.getByRole('switch', { name: '在大厅展示' });
    fireEvent.click(control);
    expect(update).toHaveBeenCalledTimes(1); expect(update).toHaveBeenCalledWith('private');
    expect(control.getAttribute('aria-checked')).toBe('false');
    expect((control as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByText('更改已生效')).toBeNull();
    fireEvent.click(control); expect(update).toHaveBeenCalledTimes(1);
    rerender(dialog({ onVisibilityChange: update, onClose: close, enabled: false }));
    rerender(dialog({ onVisibilityChange: update, onClose: close }));
    expect(screen.getByText('正在更新设置…')).toBeTruthy();
    rerender(dialog({ onVisibilityChange: update, onClose: close, visibility: 'private' }));
    expect(screen.getByText('更改已生效')).toBeTruthy();
    expect((control as HTMLButtonElement).disabled).toBe(false);
    expect(close).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog').hasAttribute('open')).toBe(true);
    expect(screen.queryByRole('button', { name: /保存设置|取消/ })).toBeNull();
  });

  it('restores the server value after rejection and permits retry', () => {
    const update = vi.fn(() => true);
    const { rerender } = render(dialog({ onVisibilityChange: update }));
    const control = screen.getByRole('switch'); fireEvent.click(control);
    rerender(dialog({ onVisibilityChange: update, enabled: false }));
    rerender(dialog({ onVisibilityChange: update, feedback: 'raw transport details' }));
    expect(control.getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('alert').textContent).toBe('设置未更新，请重试');
    expect(screen.queryByText('raw transport details')).toBeNull();
    rerender(dialog({ onVisibilityChange: update })); fireEvent.click(control);
    expect(update).toHaveBeenCalledTimes(2);
  });

  it('does not report success if submission cannot be queued', () => {
    const update = vi.fn(() => false); render(dialog({ onVisibilityChange: update }));
    const control = screen.getByRole('switch'); fireEvent.click(control);
    expect(control.getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('alert').textContent).toBe('设置未更新，请重试');
    expect(screen.queryByText('更改已生效')).toBeNull();
  });

  it('disables changes when unavailable while keeping completion reachable', () => {
    const update = vi.fn(() => true), close = vi.fn();
    render(dialog({ enabled: false, onVisibilityChange: update, onClose: close }));
    fireEvent.click(screen.getByRole('switch')); expect(update).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '完成' })); expect(close).toHaveBeenCalledOnce();
  });

  it('copies the complete room number and confirms copy success', async () => {
    render(dialog()); fireEvent.click(screen.getByRole('button', { name: '复制房间号' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('acquire_complete_room_number'));
    await waitFor(() => expect(screen.getByRole('button', { name: '房间号已复制' })).toBeTruthy());
  });

  it('shows a useful copy error instead of a false success', async () => {
    writeText.mockRejectedValue(new Error('clipboard unavailable')); render(dialog());
    fireEvent.click(screen.getByRole('button', { name: '复制房间号' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('复制未成功，请稍后重试'));
    expect(screen.queryByRole('button', { name: '房间号已复制' })).toBeNull();
  });

  it('completion closes the panel without submitting a second change', () => {
    const update = vi.fn(() => true), close = vi.fn();
    render(dialog({ onVisibilityChange: update, onClose: close }));
    fireEvent.click(screen.getByRole('switch')); fireEvent.click(screen.getByRole('button', { name: '完成' }));
    expect(update).toHaveBeenCalledOnce(); expect(close).toHaveBeenCalledOnce();
  });
});
