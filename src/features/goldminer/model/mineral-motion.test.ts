import { describe, expect, it } from 'vitest';
import { MineralMotion } from './mineral-motion';

describe('mineral contact presentation', () => {
    it('attaches at contact without snapping the mineral center onto the hook', () => {
        const motion = new MineralMotion();
        motion.move(1, { x: 100, y: 200 });
        expect(motion.move(1, { x: 100, y: 200 }, { owner: 'self', x: 95, y: 180 }))
            .toEqual({ x: 100, y: 200 });
        expect(motion.move(1, { x: 100, y: 200 }, { owner: 'self', x: 93, y: 170 }))
            .toEqual({ x: 98, y: 190 });
    });

    it('keeps the same attachment when a delayed authoritative position arrives', () => {
        const motion = new MineralMotion();
        motion.move(1, { x: 100, y: 200 });
        motion.move(1, { x: 100, y: 200 }, { owner: 'self', x: 95, y: 180 });
        const before = motion.move(1, { x: 100, y: 200 }, { owner: 'self', x: 90, y: 170 });
        expect(motion.move(1, { x: 80, y: 120 }, { owner: 'self', x: 90, y: 170 })).toEqual(before);
    });

    it('moves the mineral by exactly the hook displacement on every return frame', () => {
        const motion = new MineralMotion();
        motion.move(1, { x: 100, y: 200 });
        let previous = motion.move(1, { x: 100, y: 200 }, { owner: 'self', x: 90, y: 185 });
        for (let n = 1; n <= 20; n++) {
            const next = motion.move(1, { x: 100, y: 200 }, { owner: 'self', x: 90 - n * 2, y: 185 - n * 3 });
            expect(next.x - previous.x).toBe(-2);
            expect(next.y - previous.y).toBe(-3);
            previous = next;
        }
    });
});

describe('confirmed moving mineral',()=>{it('binds a grabbed mole to the authoritative tip even after a stale ground prediction',()=>{const motion=new MineralMotion();motion.move(1,{x:700,y:400});expect(motion.move(1,{x:300,y:200},{owner:'self',x:300,y:200,confirmed:true})).toEqual({x:300,y:200});expect(motion.move(1,{x:300,y:200},{owner:'self',x:290,y:190,confirmed:true})).toEqual({x:290,y:190});});});
