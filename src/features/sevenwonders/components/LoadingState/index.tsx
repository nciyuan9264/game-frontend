import { SevenWondersMark } from '../AppShell';
export function SevenWondersLoading({ title = '文明牌桌正在展开。', description = '正在同步牌桌与同桌玩家', fullScreen = false }: { title?: string; description?: string; fullScreen?: boolean }) {
  return <div className={`sw-loading ${fullScreen ? 'sw-loading-full' : ''}`} role="status"><SevenWondersMark size={54} /><h2>{title}</h2><p>{description}</p></div>;
}
