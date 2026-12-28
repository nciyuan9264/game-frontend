import { describe, expect, it } from 'vitest';
import fixtures from '../../../../../e2e/fixtures/warchest-authority.json';
import { toBattleGame } from '../../selectors';
import type { WarChestRoomView } from '@/api/generated/game-platform';
import { confirmedEffects, dispatchText, sceneGame } from './transitions';
const game=(value:unknown)=>toBattleGame((value as {view:{warchest:WarChestRoomView}}).view.warchest);
describe('server-confirmed Court presentation',()=>{
  it('shows real deployments, control, recruiting and the new round',()=>{
    for(const kind of ['deploy','control','recruit','round'] as const){const [before,next]=fixtures[kind].map(game);expect(confirmedEffects(before,next).map(e=>e.kind)).toContain(kind);}
  });
  it('moves a charging unit before impact at its actual attack origin',()=>{
    const [before,next]=fixtures.charge.map(game);const effects=confirmedEffects(before,next);
    expect(effects.map(e=>e.kind)).toEqual(['move','attack']);
    expect(effects[0].to).toBe(effects[1].from);expect(effects[1].attack!.attacker.cell).toBe(effects[0].to);
    expect(effects[0].keep![0].id).toBe(effects[1].attack!.defender.id);
  });
  it('keeps the last control, coronation and result in order',()=>{
    const [before,next]=fixtures.victory.map(game);const effects=confirmedEffects(before,next);expect(effects.at(-1)?.kind).toBe('victory');expect(effects[0].kind).toBe('control');
  });
  it('does not replay identical views or batches after reconnect',()=>{
    const [before,next]=fixtures.attack.map(game);expect(confirmedEffects(next,next)).toEqual([]);
    const batch={...next,log:[{...next.log[0],id:next.log[0].id+1},...next.log]};expect(confirmedEffects(before,batch)).toEqual([]);
  });
  it('renders public summaries without exposing transport JSON or hidden hands',()=>{
    const [,next]=fixtures.recruit.map(game);expect(dispatchText(next.log[0])).toContain('进入弃置区');expect(dispatchText(next.log[0])).not.toContain('{');
    expect(sceneGame(next,(1-next.selfSide) as 0|1).hand).toEqual([]);
  });
});
