import { GameLoadingState, type GameLoadingStateProps } from '@/components/GameUI/GameLoadingState';
export function TicketToRideLoading({ title = '铁路正在展开。', description = '正在同步房间与同桌玩家', ...props }: Omit<GameLoadingStateProps, 'gameType'>) {
 return <GameLoadingState {...props} gameType="tickettoride" title={title} description={description} />;
}
