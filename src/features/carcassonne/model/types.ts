import type { CarcassonneTile, CarcassonneFeature, CarcassonneRoomView, RoomPlayer } from '@/api/generated/game-platform';
import type { LobbyRoomLike } from '@/features/game-core/model/room';
export type { LobbyFilter } from '@/features/game-core/model/room';
export type Visibility = 'public' | 'private';
export interface CarcassonneRoom extends LobbyRoomLike { visibility: Visibility }
export type Player = RoomPlayer & { name?: string };
export type Tile = CarcassonneTile;
export type Feature = CarcassonneFeature;
export type RoomView = CarcassonneRoomView;
export const COLORS = ['#b75c3d', '#547767', '#a48432', '#66859d', '#8c7196'];
export const ROLE: Record<string, { name: string; place: string }> = { city: { name: '骑士', place: '城市' }, road: { name: '旅人', place: '道路' }, monastery: { name: '修士', place: '修道院' }, field: { name: '农夫', place: '农田' } };
