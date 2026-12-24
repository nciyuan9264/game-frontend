import { roomEntry as sharedRoomEntry, roomOwnerName as sharedOwnerName } from '@/features/game-core/model/room';
export const roomEntry = sharedRoomEntry;
export const roomOwnerName = sharedOwnerName;
export const tickettorideRoomInviteURL = (roomID: string) => `${window.location.origin}/game/tickettoride/match?roomID=${encodeURIComponent(roomID)}`;
export const TICKET_TO_RIDE_PUBLIC_URL = `${window.location.origin}/game/tickettoride`;
