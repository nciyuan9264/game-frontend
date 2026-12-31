import type { CascadiaCell, CascadiaPoint, CascadiaRoomView, CascadiaTile, RoomPlayer } from '@/api/generated/game-platform';
import type { LobbyRoomLike } from '@/features/game-core/model/room';
export type { CascadiaCell as Cell, CascadiaPoint as Point, CascadiaTile as Tile };
export type Visibility = 'public' | 'private';
export interface CascadiaRoom extends LobbyRoomLike { visibility: Visibility }
export type Player = RoomPlayer;
export type RoomView = CascadiaRoomView;
export const ANIMALS = ['bear', 'elk', 'salmon', 'hawk', 'fox'] as const;
export type Animal = typeof ANIMALS[number];
export const animalNames: Record<string, string> = { bear: '棕熊', elk: '马鹿', salmon: '鲑鱼', hawk: '鹰', fox: '狐狸' };
export const animalColors: Record<string, string> = { bear: '#80634b', elk: '#c8a75b', salmon: '#b96964', hawk: '#6994a0', fox: '#bf8958' };
export const habitatNames: Record<string, string> = { forest: '森林', mountain: '山地', prairie: '草原', wetland: '湿地', river: '河流' };
export const habitatColors: Record<string, string> = { forest: '#587660', mountain: '#98a5a2', prairie: '#d4b76d', wetland: '#9db59c', river: '#70a6b0' };
export const pointKey = (point: CascadiaPoint) => `${point.q},${point.r}`;
export const equal = (a?: CascadiaPoint | null, b?: CascadiaPoint | null) => !!a && !!b && a.q === b.q && a.r === b.r;
export function canPlaceAnimal(cell: CascadiaCell, animal: string) { return !cell.animal && cell.wildlife.includes(animal); }
