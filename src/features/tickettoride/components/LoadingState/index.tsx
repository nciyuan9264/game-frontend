import { TicketToRideMark } from '../AppShell';
export function TicketToRideLoading({ title = '铁路正在展开。', description = '正在同步房间与同桌玩家', fullScreen = false }: { title?: string; description?: string; fullScreen?: boolean }) { return <div className={`tr-loading ${fullScreen ? 'tr-loading-full' : ''}`} role="status"><TicketToRideMark size={54} /><h2>{title}</h2><p>{description}</p></div>; }
