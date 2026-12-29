import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import fixtures from '@/features/dev-preview/goldminer-fixtures.json';
import type { GameSnapshot } from '../model/session';
import { Result } from './Result';

vi.mock('@/features/game-core/result-share/ResultShareAction', () => ({ ResultShareAction: () => <button>分享成绩</button> }));
afterEach(cleanup);

function setup(pending = false) {
    const data = structuredClone(fixtures.find(frame => frame.key === 'end')!.view.view!.goldminer) as unknown as GameSnapshot;
    const onViewBoard = vi.fn(), onRestart = vi.fn(), onLeave = vi.fn();
    render(<MemoryRouter><Result data={data} onViewBoard={onViewBoard} onRestart={onRestart}
        onLeave={onLeave} restartPending={pending} restartDisabled={false} /></MemoryRouter>);
    return { data, onViewBoard, onRestart, onLeave };
}

describe('Gold Miner settlement', () => {
    it('orders the actual server ranks while showing cooperative success for the whole team', () => {
        const { data } = setup();
        expect(screen.getByRole('heading', { name: '合作达标！' })).toBeTruthy();
        const rows = within(screen.getByRole('list', { name: '现金排行' })).getAllByRole('listitem');
        expect(rows.map(row => within(row).getByText(/^#\d+$/).textContent)).toEqual(['#1', '#2', '#3', '#4', '#5', '#6', '#7', '#8']);
        const firstID = Object.keys(data.result!.ranks).find(id => data.result!.ranks[id] === 1)!;
        expect(rows[0].textContent).toContain(String(data.result!.money[firstID]));
        expect(screen.getByText(/合作胜负以团队目标为准/)).toBeTruthy();
    });

    it('keeps every actual round and preserves the result actions', () => {
        const { data, onViewBoard, onRestart, onLeave } = setup();
        expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(data.roomData.roundResults.length + 1);
        fireEvent.click(screen.getByRole('button', { name: '回看矿场' }));
        fireEvent.click(screen.getByRole('button', { name: '再来一局' }));
        fireEvent.click(screen.getByRole('button', { name: '回到大厅' }));
        expect(onViewBoard).toHaveBeenCalledOnce();expect(onRestart).toHaveBeenCalledOnce();expect(onLeave).toHaveBeenCalledOnce();
    });
});
