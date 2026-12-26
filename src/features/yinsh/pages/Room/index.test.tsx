import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { YinshSession } from '../../hooks/useYinshSession';
import { yinshRoomInviteURL } from '../../model/adapters';
import type { MatchSnapshot } from '../../model/session';
import { Room } from '.';

vi.mock('../../hooks/useYinshViewport', () => ({
  useYinshViewport: () => ({ isMobile: false }),
}));

const data = {
  schemaVersion: 2,
  type: 'MATCH_SYNC',
  roomID: 'yinsh room/1',
  matchID: 'match-1',
  seq: 1,
  ownerID: 'owner',
  playerID: 'owner',
  visibility: 'private',
  phaseVersion: 1,
  turnNumber: 0,
  status: 'match',
  maxPlayers: 2,
  playerOrder: ['owner', 'guest'],
  players: {
    owner: {
      playerID: 'owner',
      displayName: 'Alice',
      online: true,
      ai: false,
      ready: true,
      seatIndex: 0,
    },
    guest: {
      playerID: 'guest',
      displayName: 'Bob',
      online: true,
      ai: false,
      ready: false,
      seatIndex: 1,
    },
  },
} as MatchSnapshot;

const submit = vi.fn(() => true);
const session = {
  connection: { status: 'connected' },
  pending: undefined,
  submit,
} as unknown as YinshSession;

beforeEach(() => {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
  });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('YINSH room', () => {
  it('copies the room number and invitation URL', async () => {
    render(<Room session={session} data={data} onLeave={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '邀请好友' }));

    fireEvent.click(screen.getByRole('button', { name: '复制房间号' }));
    await waitFor(() => expect(navigator.clipboard.writeText)
      .toHaveBeenCalledWith(data.roomID));

    fireEvent.click(screen.getByRole('button', { name: '复制邀请链接' }));
    await waitFor(() => expect(navigator.clipboard.writeText)
      .toHaveBeenCalledWith(yinshRoomInviteURL(data.roomID)));
  });

  it('keeps authorized room commands in the orchestration layer', () => {
    const emptyRoom = { ...data, players: { owner: data.players.owner }, playerOrder: ['owner'] };
    const { rerender } = render(<Room session={session} data={emptyRoom} onLeave={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '在席位 2 添加人机' }));
    expect(submit).toHaveBeenCalledWith('match_add_ai', { seatIndex: 1 });

    rerender(<Room session={session} data={{ ...data, playerID: 'guest' }} onLeave={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '我准备好了' }));
    expect(submit).toHaveBeenCalledWith('match_ready', { ready: true });

    const readyRoom = { ...data, players: { ...data.players, guest: { ...data.players.guest, ready: true } } };
    rerender(<Room session={session} data={readyRoom} onLeave={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '管理席位 2' }));
    fireEvent.click(screen.getByRole('button', { name: '确认移除' }));
    expect(submit).toHaveBeenCalledWith('match_remove_player', { playerID: 'guest' });

    fireEvent.click(screen.getByRole('button', { name: '房间设置' }));
    fireEvent.click(screen.getByRole('switch', { name: '在大厅展示' }));
    expect(submit).toHaveBeenCalledWith('room_update_settings', { visibility: 'public' });
    fireEvent.click(screen.getByRole('button', { name: '完成' }));

    fireEvent.click(screen.getByRole('button', { name: '开始对局' }));
    fireEvent.click(screen.getByRole('button', { name: '确认开局' }));
    expect(submit).toHaveBeenCalledWith('match_begin');
  });
});
