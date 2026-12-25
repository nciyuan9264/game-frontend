import { AcquireMark } from '../AppShell';
import { GameLoadingState, type GameLoadingStateProps } from '@/components/GameUI/GameLoadingState';
export function AcquireLoading({ title = '下一张桌，正在就绪。', description = '正在同步房间与玩家状态', mark = <AcquireMark />, ...props }: Omit<GameLoadingStateProps, 'gameType'>) {
 return <GameLoadingState {...props} gameType="acquire" mark={mark} title={title} description={description} />;
}
