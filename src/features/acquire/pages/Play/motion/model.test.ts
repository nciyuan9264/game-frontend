import { describe, expect, it } from 'vitest';
import states from '@/features/dev-preview/game-ui-states.json';
import initialViews from '@/features/dev-preview/game-ui-fixtures.json';
import type { GameSnapshot } from '../../../model/session';
import { motionFrame, sceneFromFrames } from './model';

function view(key:string) {
  const state=states.acquire.find(value=>value.key===key)!;
  const source=structuredClone(key==='setTile'?initialViews.acquire.view.acquire:state.view.view.acquire);
  // The plugin's public replay retains this player's actual data in each frame.
  const replay=state.replay.playersData as unknown as Record<string,GameSnapshot['playerData']>;
  return {...source,roomID:state.view.roomID,matchID:state.view.matchID,playerId:'preview-player',playerData:source.playerId==='preview-player'?source.playerData:structuredClone(replay['preview-player'])} as unknown as GameSnapshot;
}
describe('Acquire authoritative motion events',()=>{
  it('does not replay unchanged snapshots or bridge room identities',()=>{
    const frame=motionFrame(view('createCompany'));
    expect(sceneFromFrames(frame,motionFrame(view('createCompany')))).toBeUndefined();
    expect(sceneFromFrames(frame,{...frame,identity:'another-room'})).toBeUndefined();
  });
  it('uses the actual last placed parcel and founder stock delta',()=>{
    const initial=motionFrame(view('setTile')),placed=motionFrame(view('createCompany')),founded=motionFrame(view('buyStock'));
    expect(sceneFromFrames(initial,placed)).toMatchObject({kind:'place',tile:placed.lastTile});
    const event=sceneFromFrames(placed,founded)!;
    expect(event.kind).toBe('found');expect(event.company).toBe('Continental');expect(event.stocks.Continental).toBe(1);
    expect(event.cells).toContain(founded.lastTile);expect(event.cash).toBe(0);
  });
  it('reflects exact cash/stock movement and does not mutate input frames',()=>{
    const before=motionFrame(view('buyStock')),saved=JSON.stringify(before);
    const after={...before,signature:'accepted-purchase',status:'setTile',money:before.money-200,stocks:{...before.stocks,Continental:before.stocks.Continental+1}};
    expect(sceneFromFrames(before,after)).toMatchObject({kind:'buy',cash:-200,stocks:{Continental:1}});
    expect(JSON.stringify(before)).toBe(saved);
  });
  it('detects the real merger and dividend frames',()=>{
    const before=motionFrame(view('buyStock')),merger=motionFrame(view('mergingSelection')),paid=motionFrame(view('mergingSettle'));
    expect(sceneFromFrames(before,merger)?.kind).toBe('merge');
    expect(sceneFromFrames(merger,paid)?.cash).toBe(paid.money-merger.money);
    expect(paid.money-merger.money).toBeGreaterThan(0);
  });
  it('celebrates a real ending once without treating liquidation as a new reward',()=>{
    const before=motionFrame(view('mergingSettle')),ended=motionFrame(view('end'));
    expect(sceneFromFrames(before,ended)).toMatchObject({kind:'finish',cash:0,stocks:{}});
    expect(sceneFromFrames(ended,{...ended,signature:'ending-refresh'})).toBeUndefined();
  });
});
