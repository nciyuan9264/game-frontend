import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import fixtures from '@/features/dev-preview/tickettoride-fixtures.json';
import type { TicketToRideSession } from '../../hooks/useTicketToRideSession';
import type { GameSnapshot } from '../../model/session';
import { Play } from '.';

vi.mock('@/features/game-core/hooks/useMobileViewport', () => ({ useMobileViewport: () => ({ isMobile: true }) }));
vi.mock('../../components/Board', () => ({ Board: ({ ticket, filter }: {ticket?: {id: string}; filter?: string}) => <div data-testid="map" data-ticket={ticket?.id} data-filter={filter} /> }));

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) { this.setAttribute('open', ''); });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) { this.removeAttribute('open'); });
});
afterEach(cleanup);
function props(scene: 'play' | 'initial' | 'tickets' = 'play') {
  const data = { ...structuredClone(fixtures[scene]), type: 'ROOM_SYNC', schemaVersion: 2 } as unknown as GameSnapshot;
  return { data, session: { connection: { status: 'connected' }, submit: vi.fn() } as unknown as TicketToRideSession,
    onLeave: vi.fn(), onStartNextMatch: vi.fn(), startNextMatchPending: false };
}
function app(input: ReturnType<typeof props>) { return <MemoryRouter><div className="tickettoride-root"><Play {...input} /></div></MemoryRouter>; }

describe('Ticket to Ride personal ticket navigation', () => {
  it('puts the joining player first without changing server turn order and renders three turn actions', () => {
    const input = props(); const order = [...input.data.roomData.playerOrder]; input.data.playerId = order[3];
    const { container } = render(app(input));
    const entry = screen.getByRole('button', { name: /查看我的票夹/ });
    expect(container.querySelector('.tr-players')?.firstElementChild).toBe(entry);
    expect(input.data.roomData.playerOrder).toEqual(order);
    expect(within(container.querySelector('.tr-main-actions') as HTMLElement).getAllByRole('button')).toHaveLength(3);
    expect(screen.queryByRole('button', {name:/^我的票夹 ·/})).toBeNull();
  });
  it('opens a read-only ticket viewer from the whole own card and keeps it open across opponent actions', () => {
    const input = props(); input.data.roomData.currentPlayer=input.data.roomData.playerOrder[1];
    const before=structuredClone(input.data); const { rerender } = render(app(input));
    fireEvent.click(screen.getByRole('button', {name:/查看我的票夹/}));
    expect(screen.getByRole('dialog',{name:'我的票夹'})).toBeTruthy();
    expect(screen.queryByRole('button',{name:/揭示新票/})).toBeNull();
    expect(input.session.submit).not.toHaveBeenCalled();
    input.data={...input.data,seq:input.data.seq+1,roomData:{...input.data.roomData,phaseVersion:input.data.roomData.phaseVersion+1,currentPlayer:input.data.roomData.playerOrder[2]}};
    rerender(app(input)); expect(screen.getByRole('dialog',{name:'我的票夹'})).toBeTruthy();
    expect(input.data.self).toEqual(before.self);
  });
  it('selects an owned ticket as map intent and closes the viewer without submitting a game action', () => {
    const input=props(); render(app(input));
    fireEvent.click(screen.getByRole('button',{name:/查看我的票夹/}));
    const dialog=screen.getByRole('dialog',{name:'我的票夹'});
    const ticket=dialog.querySelector('.tr-ticket-card') as HTMLButtonElement;
    fireEvent.click(ticket);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByTestId('map').getAttribute('data-ticket')).toBe(input.data.self!.tickets[0].id);
    expect(input.session.submit).not.toHaveBeenCalled();
  });
  it('returns from viewing tickets to the remaining draw instead of starting a different turn action', () => {
    const input=props(); input.data.roomData.gameStatus='draw';input.data.roomData.draws=1;render(app(input));
    fireEvent.click(screen.getByRole('button',{name:/查看我的票夹/}));
    fireEvent.click(screen.getByRole('button',{name:'关闭面板'}));
    expect(screen.getByRole('dialog',{name:'收集下一程的火车牌。'})).toBeTruthy();
    expect(screen.getByText('还可抽 1 张，第二张不能拿明牌机车。')).toBeTruthy();
    expect(input.session.submit).not.toHaveBeenCalled();
  });
  it('uses a separate reveal prompt for new tickets and only submits when the player confirms', () => {
    const input=props();render(app(input));fireEvent.click(screen.getByRole('button',{name:'领取新票'}));
    const dialog=screen.getByRole('dialog',{name:'领取新目的地票'});
    expect(dialog.querySelector('.tr-ticket-card')).toBeNull();
    expect(input.session.submit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button',{name:'揭示新票 · 至少保留 1 张'}));
    expect(input.session.submit).toHaveBeenCalledWith('game_draw_tickets');
  });
});

describe('Ticket to Ride dismissible ticket selection', () => {
  it.each(['initial', 'tickets'] as const)('preserves the %s selection while inspecting the map and reopening from the own card', scene => {
    const input = props(scene); render(app(input));
    const ticket = input.data.self!.pendingTickets[0];
    fireEvent.click(document.querySelector('.tr-ticket-options>button')!);
    fireEvent.click(screen.getByRole('button', { name: '查看地图' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByTestId('map').getAttribute('data-ticket')).toBe(ticket.id);
    const actions = document.querySelector('.tr-main-actions') as HTMLElement;
    expect(within(actions).getAllByRole('button').every(button => (button as HTMLButtonElement).disabled)).toBe(true);
    expect(input.session.submit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /继续选票，至少保留/ }));
    expect(document.querySelector('.tr-ticket-options>button')?.getAttribute('aria-pressed')).toBe('true');
    const confirm = screen.getByRole('button', { name: '确认保留车票' }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(scene === 'initial');
    if (scene === 'initial') fireEvent.click(document.querySelectorAll('.tr-ticket-options>button')[1]);
    fireEvent.click(confirm);
    expect(input.session.submit).toHaveBeenCalledWith('game_keep_tickets', { ticketIDs: input.data.self!.pendingTickets.slice(0, scene === 'initial' ? 2 : 1).map(t => t.id) });
  });

  it('keeps the task closed and the draft intact across snapshot and connection updates', () => {
    const input = props('initial'); const { rerender } = render(app(input));
    fireEvent.click(document.querySelector('.tr-ticket-options>button')!);
    fireEvent.click(screen.getByRole('button', { name: '关闭面板' }));
    input.data = { ...input.data, seq: input.data.seq + 1, roomData: { ...input.data.roomData, phaseVersion: input.data.roomData.phaseVersion + 1 } };
    input.session = { ...input.session, connection: { ...input.session.connection, status: 'disconnected' } };
    rerender(app(input)); expect(screen.queryByRole('dialog')).toBeNull();
    input.session = { ...input.session, connection: { ...input.session.connection, status: 'connected' } };
    rerender(app(input)); expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /继续选票，至少保留/ }));
    expect(document.querySelector('.tr-ticket-options>button')?.getAttribute('aria-pressed')).toBe('true');
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(input.session.submit).not.toHaveBeenCalled();
  });

  it('allows rules while the task is closed and prevents writes when disconnected or submitting', () => {
    const input = props('tickets'); const { rerender } = render(app(input));
    fireEvent.click(screen.getByRole('button', { name: '关闭面板' }));
    fireEvent.click(screen.getByRole('button', { name: '玩法速查' }));
    expect(screen.getByRole('dialog', { name: '玩法速查' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '关闭面板' }));
    fireEvent.click(screen.getByRole('button', { name: /继续选票，至少保留/ }));
    fireEvent.click(document.querySelector('.tr-ticket-options>button')!);
    input.session = { ...input.session, connection: { ...input.session.connection, status: 'disconnected' } };
    rerender(app(input));
    expect((screen.getByRole('button', { name: '确认保留车票' }) as HTMLButtonElement).disabled).toBe(true);
    input.session = { ...input.session, connection: { ...input.session.connection, status: 'connected' }, pending: {} as TicketToRideSession['pending'] };
    rerender(app(input));
    expect((screen.getByRole('button', { name: '确认保留车票' }) as HTMLButtonElement).disabled).toBe(true);
    expect(document.querySelector('.tr-ticket-options>button')?.getAttribute('aria-pressed')).toBe('true');
  });

  it('returns to the owned tickets after completion and opens a new task with an empty draft', () => {
    const input = props('initial'); const { rerender } = render(app(input));
    fireEvent.click(document.querySelector('.tr-ticket-options>button')!);
    fireEvent.click(screen.getByRole('button', { name: '查看地图' }));
    input.data = props().data; rerender(app(input));
    fireEvent.click(screen.getByRole('button', { name: /查看我的票夹/ }));
    expect(screen.getByRole('dialog', { name: '我的票夹' })).toBeTruthy();
    input.data = props('tickets').data; rerender(app(input));
    expect(screen.getByRole('dialog', { name: '为下一程，保留新车票。' })).toBeTruthy();
    expect(screen.getByText('已选 0 张 · 至少 1 张')).toBeTruthy();
    expect(document.querySelectorAll('.tr-ticket-options>button[aria-pressed=true]')).toHaveLength(0);
  });
});
