import type { TicketToRideRoomView, RoomPlayer } from '@/api/generated/game-platform';
import type { LobbyRoomLike } from '@/features/game-core/model/room';
export type { LobbyFilter } from '@/features/game-core/model/room';
export type Visibility = 'public' | 'private';
export interface TicketToRideRoom extends LobbyRoomLike { visibility: Visibility }
export type Player = RoomPlayer;
export type RoomView = TicketToRideRoomView;
export const phases: Record<string, string> = { waiting: '等待入场', initial_tickets: '初始目的地选票', turn: '选择本手行动', draw: '继续抽取火车牌', tickets: '保留新目的地票', end: '旅程结束' };
