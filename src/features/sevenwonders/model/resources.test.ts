import { describe, expect, it } from 'vitest';
import { cityResources } from './resources';
import type { Board } from './types';
const board = (patch: Partial<Board>): Board => ({ coins:7,cards:[],wonders:[],built:[],tokens:[],production:[0,0,0,0,0],science:[],score:0,breakdown:{buildings:0,blue:0,wonders:0,guilds:0,progress:0,military:0,coins:0,total:0},...patch });
describe('public city production', () => {
 it('uses the authoritative fixed vector without treating flexible production as five inventories', () => {const data=cityResources(board({production:[1,2,0,0,0],cards:['forum'],wonders:['piraeus'],built:['piraeus']}));expect(data.fixed).toEqual([1,2,0,0,0]);expect(data.flexible).toEqual([{id:'forum',name:'商贸广场',resources:[3,4]},{id:'piraeus',name:'比雷埃夫斯港',resources:[3,4]}])});
 it('excludes unbuilt wonders and keeps bank discounts separate from production', () => {const data=cityResources(board({cards:['customs-house','stone-reserve'],wonders:['lighthouse']}));expect(data.flexible).toEqual([]);expect(data.fixed).toEqual([0,0,0,0,0]);expect(data.discounts).toEqual([1,3,4])});
});
