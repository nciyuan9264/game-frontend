import { roomEntry as sharedRoomEntry, roomOwnerName as sharedOwnerName } from '@/features/game-core/model/room';
export const roomEntry = sharedRoomEntry;
export const roomOwnerName = sharedOwnerName;
export const yahtzeeRoomInviteURL = (roomID: string) => `${window.location.origin}/game/yahtzee/match?roomID=${encodeURIComponent(roomID)}`;
export const YAHTZEE_PUBLIC_URL = `${window.location.origin}/game/yahtzee`;

