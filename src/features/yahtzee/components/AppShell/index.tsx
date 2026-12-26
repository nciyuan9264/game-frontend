import type { ReactNode } from 'react';
import { BookOpen, Bot, LayoutGrid, Dices, Trophy, UserRound } from 'lucide-react';
import { GameAppShell } from '@/components/GameUI/GameAppShell';
import { GameAvatar } from '@/components/GameUI/GameAvatar';
import gameRoot from '@/components/GameUI/styles/root.module.less';
import type { AuthProfile } from '@/features/game-core/api/auth';
import { useYahtzeeBrowserTheme } from '../../hooks/useYahtzeeBrowserTheme';
import '../../styles/root.css';
import '../../styles/play.css';
export function YahtzeeMark({ size = 32 }: { size?: number }) { return <span className="yz-mark" style={{ width: size, height: size }}><Dices size={size * .58} strokeWidth={1.6} /></span>; }
export function PlayerAvatar({ name, avatar, ai, size = 36 }: { name: string; avatar?: string; ai?: boolean; size?: number }) { return <GameAvatar className="yz-avatar" name={name} avatar={avatar} ai={ai} size={size} renderFallback={() => ai ? <Bot size={size * .46} /> : <UserRound size={size * .56} />} />; }
const navigation = [
  { path: '/game/yahtzee', title: '骰桌大厅', desktopLabel: '大厅', mobileLabel: '大厅', icon: <LayoutGrid size={21} /> },
  { path: '/game/yahtzee/rankings', title: '骰桌排行', desktopLabel: '排行', mobileLabel: '排行', icon: <Trophy size={21} /> },
  { path: '/game/yahtzee/guide', title: '骰桌手册', desktopLabel: '玩法', mobileLabel: '玩法', icon: <BookOpen size={21} /> },
  { path: '/game/yahtzee/me', title: '我的牌局', desktopLabel: '我的', mobileLabel: '我的', icon: <UserRound size={21} /> },
];
const classes = Object.fromEntries(['shell', 'inMatch', 'hideHeader', 'rail', 'monogram', 'active', 'railBottom', 'main', 'header', 'brand', 'brandLink', 'divider', 'breadcrumb', 'tools', 'environment', 'profile', 'content', 'mobileNav'].map(key => [key, `yz-${key.replace(/[A-Z]/g, char => `-${char.toLowerCase()}`)}`]));
export function AppShell({ children, title, profile, inMatch = false, hideHeader = false, compactMobileFooter = false, tools }: { children: ReactNode; title: string; profile?: Pick<AuthProfile, 'name'> & { avatar?: string }; inMatch?: boolean; hideHeader?: boolean; compactMobileFooter?: boolean; tools?: ReactNode }) {
  useYahtzeeBrowserTheme();
  return <GameAppShell rootClassName={`yahtzee-root ${gameRoot.root}`} classes={classes} basePath="/game/yahtzee" navigation={navigation} title={title} profile={profile} inMatch={inMatch} hideHeader={hideHeader} compactMobileFooter={compactMobileFooter} tools={tools} renderMark={() => <YahtzeeMark />} renderBrand={() => <><YahtzeeMark /><span><b>Yahtzee</b><small>好运要掷，好分要想</small></span></>} renderAvatar={props => <PlayerAvatar {...props} />} showRailInMatch={false} showOnlineStatus={false} labels={{ home: '骰桌大厅', navigation: 'Yahtzee 导航', mobileNavigation: 'Yahtzee 手机导航', profile: '个人资料', currentPlayer: '当前玩家' }}>{children}</GameAppShell>;
}

