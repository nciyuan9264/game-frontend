import { CarcassonneMark } from '../AppShell';
export function CarcassonneLoading({ title = '风景正在展开。', description = '正在同步牌桌与同桌玩家', fullScreen = false }: { title?: string; description?: string; fullScreen?: boolean }) {
  return <div className={`cc-loading ${fullScreen ? 'cc-loading-full' : ''}`} role="status"><CarcassonneMark size={54} /><h2>{title}</h2><p>{description}</p></div>;
}
