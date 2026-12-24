import { roomEntry as sharedRoomEntry, roomOwnerName as sharedOwnerName } from '@/features/game-core/model/room';
export const roomEntry = sharedRoomEntry;
export const roomOwnerName = sharedOwnerName;
export const carcassonneRoomInviteURL = (roomID: string) => `${window.location.origin}/game/carcassonne/match?roomID=${encodeURIComponent(roomID)}`;
export const CARCASSONNE_PUBLIC_URL = `${window.location.origin}/game/carcassonne`;
