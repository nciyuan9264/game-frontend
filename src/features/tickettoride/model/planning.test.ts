import { describe, expect, it } from 'vitest';
import { planTicket } from './planning';
const ticket = { id: 'VAN-SEA', a: 'VAN', b: 'SEA', points: 0 };
describe('classic USA destination planning', () => {
 it('uses the Calgary detour when an opponent closes a double route in two or three player games', () => { for (const players of [2, 3]) { const plan = planTicket({ 'VAN-SEA-0': 1 }, 0, ticket, players); expect(plan.remaining).toBe(7); expect(plan.ids).not.toContain('VAN-SEA-1'); } });
 it('keeps the second track available for a different player at four or five players', () => { for (const players of [4, 5]) { const plan = planTicket({ 'VAN-SEA-0': 1 }, 0, ticket, players); expect(plan.remaining).toBe(1); expect(plan.ids).toEqual(['VAN-SEA-1']); } });
});
