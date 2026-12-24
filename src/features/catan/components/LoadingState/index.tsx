import { CatanMark } from '../AppShell';
export function CatanLoading({ title = '海岛正在展开。', description = '正在同步房间与同桌玩家', fullScreen = false }: { title?: string; description?: string; fullScreen?: boolean }) { return <div className={`ct-loading ${fullScreen ? 'ct-loading-full' : ''}`} role="status"><CatanMark size={54} /><h2>{title}</h2><p>{description}</p></div>; }
