import type { ReactNode } from 'react';
import { BookOpen, Bot, LayoutGrid, TrainFront, Trophy, UserRound } from 'lucide-react';
import { GameAppShell } from '@/components/GameUI/GameAppShell';
import { GameAvatar } from '@/components/GameUI/GameAvatar';
import gameRoot from '@/components/GameUI/styles/root.module.less';
import type { AuthProfile } from '@/features/game-core/api/auth';
import '../../styles/root.css';
import '../../styles/play.css';
export function TicketToRideMark({ size = 32 }: { size?: number }) { return <span className="tr-mark" style={{ width: size, height: size }}><TrainFront size={size * .58} strokeWidth={1.6} /></span>; }
export function PlayerAvatar({ name, avatar, ai, size = 36 }: { name: string; avatar?: string; ai?: boolean; size?: number }) { return <GameAvatar className="tr-avatar" name={name} avatar={avatar} ai={ai} size={size} renderFallback={() => ai ? <Bot size={size * .46} /> : <TrainFront size={size * .46} />} />; }
const navigation = [
  { path: '/game/tickettoride', title: '铁路大厅', desktopLabel: '大厅', mobileLabel: '大厅', icon: <LayoutGrid size={21} /> },
  { path: '/game/tickettoride/rankings', title: '旅程排行', desktopLabel: '排行', mobileLabel: '排行', icon: <Trophy size={21} /> },
  { path: '/game/tickettoride/guide', title: '旅人手册', desktopLabel: '玩法', mobileLabel: '玩法', icon: <BookOpen size={21} /> },
  { path: '/game/tickettoride/me', title: '我的旅程', desktopLabel: '我的', mobileLabel: '我的', icon: <UserRound size={21} /> },
];
const classes = Object.fromEntries(['shell', 'inMatch', 'hideHeader', 'rail', 'monogram', 'active', 'railBottom', 'main', 'header', 'brand', 'brandLink', 'divider', 'breadcrumb', 'tools', 'environment', 'profile', 'content', 'mobileNav'].map(key => [key, `tr-${key.replace(/[A-Z]/g, char => `-${char.toLowerCase()}`)}`]));
export function AppShell({ children, title, profile, inMatch = false, hideHeader = false, compactMobileFooter = false, tools }: { children: ReactNode; title: string; profile?: Pick<AuthProfile, 'name'> & { avatar?: string }; inMatch?: boolean; hideHeader?: boolean; compactMobileFooter?: boolean; tools?: ReactNode }) {
  return <GameAppShell rootClassName={`tickettoride-root ${gameRoot.root}`} classes={classes} basePath="/game/tickettoride" navigation={navigation} title={title} profile={profile} inMatch={inMatch} hideHeader={hideHeader} compactMobileFooter={compactMobileFooter} tools={tools} renderMark={() => <TicketToRideMark />} renderBrand={() => <><TicketToRideMark /><span><b>Ticket to Ride<span>!</span></b><small>一路去远方</small></span></>} renderAvatar={props => <PlayerAvatar {...props} />} showRailInMatch={false} showOnlineStatus={false} labels={{ home: '铁路大厅', navigation: 'TicketToRide 导航', mobileNavigation: 'TicketToRide 手机导航', profile: '个人资料', currentPlayer: '当前玩家' }}>{children}</GameAppShell>;
}
