import { GameProfilePage, type GameProfilePageProps } from '../GamePublicPages/GameProfilePage';
export type GameMobileProfileProps = GameProfilePageProps;
export function GameMobileProfile(props: GameMobileProfileProps) {
  return <GameProfilePage {...props} logoutVisibility="admin-only" />;
}
