import { roomEntry as sharedRoomEntry, roomOwnerName as sharedOwnerName } from '@/features/game-core/model/room';
export const roomEntry = sharedRoomEntry;
export const roomOwnerName = sharedOwnerName;
export const catanRoomInviteURL = (roomID: string) => `${window.location.origin}/game/catan/match?roomID=${encodeURIComponent(roomID)}`;
export const CATAN_PUBLIC_URL = `${window.location.origin}/game/catan`;
