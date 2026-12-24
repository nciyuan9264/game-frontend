import { AzulMark } from '../AppShell';
export function AzulLoading({ title = '花砖正在铺开。', description = '正在同步工坊与同桌玩家', fullScreen = false }: { title?: string; description?: string; fullScreen?: boolean }) {
  return <div className={`az-loading ${fullScreen ? 'az-loading-full' : ''}`} role="status"><AzulMark size={54} /><h2>{title}</h2><p>{description}</p></div>;
}
