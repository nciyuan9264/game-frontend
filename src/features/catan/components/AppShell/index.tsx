import type { ReactNode } from 'react';
import { BookOpen, Bot, LayoutGrid, Ship, Trophy, UserRound } from 'lucide-react';
import { GameAppShell } from '@/components/GameUI/GameAppShell';
import { GameAvatar } from '@/components/GameUI/GameAvatar';
import gameRoot from '@/components/GameUI/styles/root.module.less';
import type { AuthProfile } from '@/features/game-core/api/auth';
import '../../styles/root.css';
import '../../styles/play.css';
export function CatanMark({ size = 32 }: { size?: number }) { return <span className="ct-mark" style={{ width: size, height: size }}><Ship size={size * .58} strokeWidth={1.6} /></span>; }
export function PlayerAvatar({ name, avatar, ai, size = 36 }: { name: string; avatar?: string; ai?: boolean; size?: number }) { return <GameAvatar className="ct-avatar" name={name} avatar={avatar} ai={ai} size={size} renderFallback={() => ai ? <Bot size={size * .46} /> : <Ship size={size * .46} />} />; }
const navigation = [
  { path: '/game/catan', title: '海岛大厅', desktopLabel: '大厅', mobileLabel: '大厅', icon: <LayoutGrid size={21} /> },
  { path: '/game/catan/rankings', title: '远征排行', desktopLabel: '排行', mobileLabel: '排行', icon: <Trophy size={21} /> },
  { path: '/game/catan/guide', title: '航海手册', desktopLabel: '玩法', mobileLabel: '玩法', icon: <BookOpen size={21} /> },
  { path: '/game/catan/me', title: '我的远征', desktopLabel: '我的', mobileLabel: '我的', icon: <UserRound size={21} /> },
];
const classes = Object.fromEntries(['shell', 'inMatch', 'hideHeader', 'rail', 'monogram', 'active', 'railBottom', 'main', 'header', 'brand', 'brandLink', 'divider', 'breadcrumb', 'tools', 'environment', 'profile', 'content', 'mobileNav'].map(key => [key, `ct-${key.replace(/[A-Z]/g, char => `-${char.toLowerCase()}`)}`]));
export function AppShell({ children, title, profile, inMatch = false, hideHeader = false, compactMobileFooter = false, tools }: { children: ReactNode; title: string; profile?: Pick<AuthProfile, 'name'> & { avatar?: string }; inMatch?: boolean; hideHeader?: boolean; compactMobileFooter?: boolean; tools?: ReactNode }) {
  return <GameAppShell rootClassName={`catan-root ${gameRoot.root}`} classes={classes} basePath="/game/catan" navigation={navigation} title={title} profile={profile} inMatch={inMatch} hideHeader={hideHeader} compactMobileFooter={compactMobileFooter} tools={tools} renderMark={() => <CatanMark />} renderBrand={() => <><CatanMark /><span><b>CATAN<span> · </span></b><small>去建立你的岛屿</small></span></>} renderAvatar={props => <PlayerAvatar {...props} />} showRailInMatch={false} showOnlineStatus={false} labels={{ home: '海岛大厅', navigation: 'Catan 导航', mobileNavigation: 'Catan 手机导航', profile: '个人资料', currentPlayer: '当前玩家' }}>{children}</GameAppShell>;
}
