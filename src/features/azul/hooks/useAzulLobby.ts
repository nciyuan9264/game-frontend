import { useLobbyRooms } from '@/features/game-core/hooks/useLobbyRooms';
import { listAzulRooms } from '../api/room';
import { roomOwnerName } from '../model/adapters';
import type { AzulRoom } from '../model/types';

const loadRooms = async (signal: AbortSignal) =>
  (await listAzulRooms(signal)).rooms ?? [];

const mapError = (reason: unknown, timedOut: boolean) => ({
  message: timedOut
    ? '大厅请求超时，正在尝试重新连接。'
    : reason instanceof Error ? reason.message : '暂时无法连接大厅',
  code: '',
});

export const useAzulLobby = () => useLobbyRooms<AzulRoom>({
  loadRooms,
  getOwnerName: roomOwnerName,
  mapError,
});
