import type { AzulPlayerState, AzulMoveOption, AzulRoomView, RoomPlayer } from '@/api/generated/game-platform';
import type { LobbyRoomLike } from '@/features/game-core/model/room';
export type { LobbyFilter } from '@/features/game-core/model/room';
export type Visibility = 'public' | 'private';
export interface AzulRoom extends LobbyRoomLike { visibility: Visibility }
export type Player = RoomPlayer & { name?: string };
export type Board = AzulPlayerState;
export type MoveOption = AzulMoveOption;
export type RoomView = AzulRoomView;
export const colorNames = ['蓝砖', '黄砖', '红砖', '黑砖', '白砖'];
export const colorEnglish = ['blue', 'yellow', 'red', 'black', 'white'];
export const wallColumn = (row: number, color: number) => (row + color) % 5;
export const wallColor = (row: number, col: number) => (col - row + 5) % 5;
export const penalties = [1, 1, 2, 2, 2, 3, 3];
export const sourceName = (source: number) => source < 0 ? '中央区' : `工坊 ${source + 1}`;
export const emptyBoard = (): Board => ({ score: 0, lines: Array.from({ length: 5 }, () => ({ color: -1, count: 0 })), wall: Array.from({ length: 5 }, () => Array<boolean>(5).fill(false)), floor: [] });
