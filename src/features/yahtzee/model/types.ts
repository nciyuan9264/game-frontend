import type { RoomPlayer } from '@/api/generated/game-platform';
import type { LobbyRoomLike } from '@/features/game-core/model/room';

export type Player = RoomPlayer;
export type Visibility = 'public' | 'private';
export interface YahtzeeRoom extends LobbyRoomLike { visibility: Visibility; roomPlayer: Player[] }
export const categories = [
  { id: 'ones', label: '一点', rule: '只计 1 点骰子' },
  { id: 'twos', label: '二点', rule: '只计 2 点骰子' },
  { id: 'threes', label: '三点', rule: '只计 3 点骰子' },
  { id: 'fours', label: '四点', rule: '只计 4 点骰子' },
  { id: 'fives', label: '五点', rule: '只计 5 点骰子' },
  { id: 'sixes', label: '六点', rule: '只计 6 点骰子' },
  { id: 'three-kind', label: '三条', rule: '至少三颗同点 · 总和' },
  { id: 'four-kind', label: '四条', rule: '至少四颗同点 · 总和' },
  { id: 'full-house', label: '葫芦', rule: '三颗 + 两颗同点 · 25' },
  { id: 'small-straight', label: '小顺子', rule: '四个连续点数 · 30' },
  { id: 'large-straight', label: '大顺子', rule: '五个连续点数 · 40' },
  { id: 'yahtzee', label: 'Yahtzee!', rule: '五颗同点 · 50' },
  { id: 'chance', label: '机会', rule: '任意组合 · 总和' },
] as const;
export const categoryName = (id: string) => categories.find(c => c.id === id)?.label ?? id;
