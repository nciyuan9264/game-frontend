import type { CatanRoomView, RoomPlayer } from '@/api/generated/game-platform';
import type { LobbyRoomLike } from '@/features/game-core/model/room';
export type { LobbyFilter } from '@/features/game-core/model/room';
export type Visibility = 'public' | 'private';
export interface CatanRoom extends LobbyRoomLike { visibility: Visibility }
export type Player = RoomPlayer;
export type RoomView = CatanRoomView;
export const resources = ['木材', '砖块', '羊毛', '麦子', '矿石'] as const;
export const resourceColors = ['#a5bf91', '#e8a075', '#c4c59a', '#e6c66f', '#b1c2c8'];
export const resourceBackgrounds = ['#2e4234', '#513931', '#424933', '#4b4129', '#33494c'];
export const playerColors = ['#d77951', '#80b5b0', '#d7b372', '#a599c0'];
export const buildingNames: Record<string, string> = { road: '道路', settlement: '村庄', city: '城市', development: '发展卡' };
export const buildingCosts: Record<string, number[]> = { road: [1, 1, 0, 0, 0], settlement: [1, 1, 1, 1, 0], city: [0, 0, 0, 2, 3], development: [0, 0, 1, 1, 1] };
export const cardNames = ['骑士', '修路', '丰收', '垄断', '胜利点'];
export const cardDescriptions = [
  '移动强盗，随机拿取相邻对手的1张资源。',
  '免费修建最多2条道路，仍需遵守连接规则。',
  '从银行领取2张资源，可以选择同一种类。',
  '选择一种资源，取得所有对手的该类手牌。',
  '每张秘密计1分，无需打出；自己回合达到10分获胜。',
];
export const phases: Record<string, string> = { waiting: '等待入场', setup_settlement: '放置起始村庄', setup_road: '放置相连道路', roll: '掷骰收获', action: '建设与交易', discard: '强制弃牌', robber: '移动强盗', steal: '随机偷取资源', free_roads: '免费修路', end: '远征结束' };
