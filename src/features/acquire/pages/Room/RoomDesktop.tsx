import { RoomMobile } from './RoomMobile';
import type { RoomProps } from './parts';

/** Compatibility entry; both devices share GameRoomPage. */
export function RoomDesktop(props: RoomProps) { return <RoomMobile {...props} />; }
