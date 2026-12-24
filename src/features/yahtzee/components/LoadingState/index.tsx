import { YahtzeeMark } from '../AppShell';
export function YahtzeeLoading({ title = '骰桌正在展开。', description = '正在同步房间与同桌玩家', fullScreen = false }: { title?: string; description?: string; fullScreen?: boolean }) { return <div className={`yz-loading ${fullScreen ? 'yahtzee-root yz-loading-full' : ''}`} role="status"><YahtzeeMark size={54} /><h2>{title}</h2><p>{description}</p></div>; }

