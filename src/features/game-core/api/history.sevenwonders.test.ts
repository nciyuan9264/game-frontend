import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GetSnapshot, ListSnapshots } from '@/api/generated/game-platform';
import { getSnapshot } from './history';
vi.mock('@/api/generated/game-platform', async importOriginal => ({ ...await importOriginal<typeof import('@/api/generated/game-platform')>(), GetSnapshot:vi.fn(), ListSnapshots:vi.fn() }));
const frame={seq:-1,totalEvents:8,roomData:{gameStatus:'draft_wonders'},playersData:{}};
const page=(snapshots:unknown[])=>({data:{snapshots,totalEvents:8,totalSnapshots:9,page:{offset:0,limit:1,total:9,hasMore:true}}}) as unknown as Awaited<ReturnType<typeof ListSnapshots>>;
beforeEach(()=>vi.clearAllMocks());
describe('Seven Wonders typed replay transport',()=>{
 it('loads the initial frame from offset zero without the empty single-frame gateway wrapper',async()=>{vi.mocked(ListSnapshots).mockResolvedValue(page([{sevenwonders:frame}]));const value=await getSnapshot<{seq:number}>(2017,-1,'sevenwonders');expect(value.seq).toBe(-1);expect(ListSnapshots).toHaveBeenCalledWith(expect.objectContaining({id:'2017',game_type:'sevenwonders',offset:0,limit:1}),expect.anything());expect(GetSnapshot).not.toHaveBeenCalled()});
 it('maps an event sequence to its bounded page offset',async()=>{vi.mocked(ListSnapshots).mockResolvedValue(page([{sevenwonders:{...frame,seq:5}}]));expect((await getSnapshot<{seq:number}>(2017,5,'sevenwonders')).seq).toBe(5);expect(ListSnapshots).toHaveBeenCalledWith(expect.objectContaining({offset:6,limit:1}),expect.anything())});
 it('rejects an unavailable or wrong-game materialized frame',async()=>{vi.mocked(ListSnapshots).mockResolvedValueOnce(page([]));await expect(getSnapshot(2017,-1,'sevenwonders')).rejects.toThrow('回放快照不可用');vi.mocked(ListSnapshots).mockResolvedValueOnce(page([{azul:frame}]));await expect(getSnapshot(2017,-1,'sevenwonders')).rejects.toThrow('不匹配')});
 it('rejects invalid event indexes before fetching',async()=>{await expect(getSnapshot(2017,-2,'sevenwonders')).rejects.toThrow('序号无效');expect(ListSnapshots).not.toHaveBeenCalled()});
});
