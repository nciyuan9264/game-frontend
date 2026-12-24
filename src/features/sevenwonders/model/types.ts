import type { RoomPlayer, SevenWondersPlayerState, SevenWondersMove } from '@/api/generated/game-platform';
import type { LobbyRoomLike } from '@/features/game-core/model/room';
export type { LobbyFilter } from '@/features/game-core/model/room';
export type Visibility = 'public' | 'private';
export interface SevenWondersRoom extends LobbyRoomLike { visibility: Visibility }
export type Player = RoomPlayer;
export type Board = SevenWondersPlayerState;
export type MoveOption = SevenWondersMove;
export interface Building { id: string; name: string; english: string; age: number; kind: string; cost: number[]; coins: number; points: number; shields: number; science: string; production: number[]; flex: number[] | null; discount: number[] | null; gain: number; gainKind: string; gainRate: number; link: string; chain: string; guild: string; art: number }
export interface Wonder { id: string; name: string; english: string; cost: number[]; points: number; gain: number; loss: number; shields: number; again: boolean; flex: number[] | null; special: string; art: number }
export interface ProgressToken { id: string; name: string; description: string; points: number; gain: number }
export const resourceNames = ['木材', '石料', '黏土', '玻璃', '莎草纸'];
export const scienceNames: Record<string, string> = { quill: '羽笔', wheel: '齿轮', compass: '圆规', mortar: '研钵', sundial: '日晷', globe: '天球', astrolabe: '浑仪', law: '法律' };
export const kindNames: Record<string, string> = { brown: '原材料', grey: '制成品', blue: '市政', red: '军事', green: '科技', yellow: '商业', purple: '行会' };
export const phaseNames: Record<string, string> = { waiting: '等待入场', draft_wonders: '奇迹选秀', playing: '选择建筑', choose_progress: '领取进步标记', resolve_wonder: '完成奇迹效果', choose_starter: '选择时代先手', end: '对局结束' };
