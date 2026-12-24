import { roomEntry as sharedRoomEntry, roomOwnerName as sharedOwnerName } from '@/features/game-core/model/room';
export const roomEntry = sharedRoomEntry;
export const roomOwnerName = sharedOwnerName;
export const azulRoomInviteURL = (roomID: string) => `${window.location.origin}/game/azul/match?roomID=${encodeURIComponent(roomID)}`;
export const AZUL_PUBLIC_URL = `${window.location.origin}/game/azul`;
