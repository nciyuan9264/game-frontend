import { roomEntry as sharedRoomEntry, roomOwnerName as sharedOwnerName } from '@/features/game-core/model/room';
export const roomEntry = sharedRoomEntry;
export const roomOwnerName = sharedOwnerName;
export const sevenwondersRoomInviteURL = (roomID: string) => `${window.location.origin}/game/sevenwonders/match?roomID=${encodeURIComponent(roomID)}`;
export const SEVENWONDERS_PUBLIC_URL = `${window.location.origin}/game/sevenwonders`;
