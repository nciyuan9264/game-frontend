import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StandardGameRoomPage } from '.';

afterEach(cleanup);
describe('shared room readiness', () => {
  it('states the actual missing count and keeps start disabled until all required players are ready', () => {
    const player = { ai: false, ready: true, online: true };
    const data = { roomID: 'ROOM-1', ownerID: 'owner', playerID: 'owner', maxPlayers: 4,
      playerOrder: ['owner'], visibility: 'public' as const, players: { owner: player } };
    const start = vi.fn();
    const props = { data, minPlayers: 3, enabled: true, getPlayerName: (id: string) => id,
      renderAvatar: () => <span>头像</span>, onStart: start, onLeave: vi.fn(), onInvite: vi.fn(),
      onSettings: vi.fn(), onAddAI: vi.fn(), onRemove: vi.fn(), onReady: vi.fn(),
      copy: { kicker: '房间号', gameLabel: '经典对局', facts: [], summary: [], summaryTitle: '准备房',
        ownerHint: '邀请朋友', memberHint: '准备后开局', ownerDescription: '由房主开始',
        memberReadyDescription: '等待房主', memberWaitingDescription: '准备后开局' } };
    const { rerender } = render(<StandardGameRoomPage {...props} />);
    expect(screen.getByText('还需 2 位玩家入座。')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '开始对局' }));
    expect(start).not.toHaveBeenCalled();
    rerender(<StandardGameRoomPage {...props} data={{ ...data,
      playerOrder: ['owner', 'peer-1', 'peer-2'], players: { owner: player, 'peer-1': player, 'peer-2': player } }} />);
    fireEvent.click(screen.getByRole('button', { name: '开始对局' }));
    expect(start).toHaveBeenCalledOnce();
  });
});
