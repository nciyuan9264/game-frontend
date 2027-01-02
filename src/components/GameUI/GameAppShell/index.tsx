import type { CSSProperties, ReactNode } from 'react';
import { BookOpen, Home, LayoutGrid, Trophy, UserRound } from 'lucide-react';
import { GameUIProvider } from '@/features/game-core/ui/context';
import { getGameUIConfig, gameThemeStyle } from '@/features/game-core/ui/registry';
import { Link, NavLink } from 'react-router-dom';
import layoutStyles from './index.module.less';
import { GameMusicControl } from '../GameAudio/GameMusicControl';
import { GameSurfaceViewportContext, useGameElementSize, useGameLayoutViewport, viewportStyle } from '../GameViewport';

export interface GameShellNavigationItem {
  path: string;
  title: string;
  icon: ReactNode;
  mobileIcon?: ReactNode;
  desktopLabel?: ReactNode;
  mobileLabel?: ReactNode;
}

export interface GameShellProfile {
  name: string;
  avatar?: string;
}

export interface GameAppShellClasses {
  shell?: string;
  inMatch?: string;
  hideRail?: string;
  hideHeader?: string;
  rail?: string;
  monogram?: string;
  active?: string;
  railBottom?: string;
  onlineDot?: string;
  main?: string;
  header?: string;
  brand?: string;
  brandLink?: string;
  divider?: string;
  breadcrumb?: string;
  tools?: string;
  environment?: string;
  profile?: string;
  matchProfile?: string;
  profileName?: string;
  content?: string;
  mobileNav?: string;
}

interface AvatarRenderProps extends GameShellProfile {
  size: number;
  location: 'rail' | 'header';
}

export interface GameAppShellProps {
  children: ReactNode;
  rootClassName?: string;
  classes: GameAppShellClasses;
  basePath: string;
  navigation: readonly GameShellNavigationItem[];
  title: string;
  profile?: GameShellProfile;
  inMatch?: boolean;
  hideRail?: boolean;
  hideHeader?: boolean;
  compactMobileFooter?: boolean;
  tools?: ReactNode;
  renderMark: () => ReactNode;
  renderBrand: () => ReactNode;
  renderAvatar: (props: AvatarRenderProps) => ReactNode;
  renderProfileLabel?: (profile: GameShellProfile) => ReactNode;
  profileAccessory?: ReactNode;
  renderBreadcrumb?: (title: string) => ReactNode;
  railAccessory?: ReactNode;
  renderFeedback?: () => ReactNode;
  showRailInMatch?: boolean;
  showOnlineStatus?: boolean;
  environmentLabel?: string;
  labels: {
    home: string;
    navigation: string;
    mobileNavigation: string;
    profile: string;
    currentPlayer: string;
    platformHome?: string;
  };
  railAvatarSize?: number;
  headerAvatarSize?: number;
}

export function GameAppShell({
  children,
  rootClassName,
  classes,
  basePath,
  navigation,
  title,
  profile,
  inMatch = false,
  hideRail = false,
  hideHeader = false,
  compactMobileFooter = false,
  tools,
  renderMark,
  renderBrand,
  renderAvatar,
  renderProfileLabel = currentProfile => currentProfile.name,
  profileAccessory,
  renderBreadcrumb = currentTitle => currentTitle,
  railAccessory,
  renderFeedback,
  showRailInMatch = true,
  showOnlineStatus = true,
  environmentLabel,
  labels,
  railAvatarSize = 40,
  headerAvatarSize = 36,
}: GameAppShellProps) {
  const viewport = useGameLayoutViewport();
  const config = getGameUIConfig(basePath.split('/')[2] ?? '');
  const fixedNavigation: readonly GameShellNavigationItem[] = config ? [
    { path: basePath, title: '大厅', desktopLabel: '大厅', mobileLabel: '大厅', icon: <LayoutGrid size={21} /> },
    { path: `${basePath}/rankings`, title: '排行', desktopLabel: '排行', mobileLabel: '排行', icon: <Trophy size={21} /> },
    { path: `${basePath}/guide`, title: '玩法', desktopLabel: '玩法', mobileLabel: '玩法', icon: <BookOpen size={21} /> },
    { path: `${basePath}/me`, title: '我的', desktopLabel: '我的', mobileLabel: '我的', icon: <UserRound size={21} /> },
  ] : navigation;
  const canonicalBrand = () => renderBrand();
  const effectiveHideHeader = hideHeader || !!config && inMatch;
  const surface = useGameElementSize<HTMLElement>();
  const shellClassName = [
    rootClassName,
    classes.shell,
    layoutStyles.viewportShell,
    inMatch ? classes.inMatch : '',
    hideRail ? classes.hideRail : '',
    effectiveHideHeader ? classes.hideHeader : '',
    effectiveHideHeader ? layoutStyles.noHeader : '',
    compactMobileFooter ? layoutStyles.compactMobileShell : '',
  ].filter(Boolean).join(' ');
  const showRail = !hideRail && (!inMatch || !config && showRailInMatch);
  const fallbackProfile = profile ?? { name: '玩家' };

  return <GameUIProvider config={config}><div className={shellClassName} data-game-shell={inMatch ? 'match' : 'app'}
    data-game-type={config?.gameType} data-game-ui-owned={config ? '' : undefined} style={{...config ? gameThemeStyle(config) : {}, ...viewportStyle(viewport)}}>
    {showRail && <aside className={classes.rail}>
      {inMatch
        ? <span className={classes.monogram}>{renderMark()}</span>
        : <Link className={classes.monogram} to={basePath} aria-label={labels.home}>{renderMark()}</Link>}
      {!inMatch && <nav aria-label={labels.navigation}>
        {(config ? fixedNavigation : fixedNavigation.slice(0, 3)).map(item => <NavLink
          key={item.path}
          to={item.path}
          end
          title={item.title}
          className={({ isActive }) => isActive ? classes.active ?? '' : ''}
        >
          {item.icon}<span>{item.desktopLabel ?? item.title}</span>
        </NavLink>)}
      </nav>}
      <div className={classes.railBottom}>
        {railAccessory}
        {showOnlineStatus && <span className={classes.onlineDot} />}
        {inMatch
          ? <span aria-label={labels.currentPlayer}>{renderAvatar({
            ...fallbackProfile,
            size: railAvatarSize,
            location: 'rail',
          })}</span>
          : <Link to={`${basePath}/me`} aria-label={labels.profile}>{renderAvatar({
            ...fallbackProfile,
            size: railAvatarSize,
            location: 'rail',
          })}</Link>}
      </div>
    </aside>}
    <div className={[
      classes.main,
      layoutStyles.shellMain,
      compactMobileFooter ? layoutStyles.compactMobileShell : '',
    ].filter(Boolean).join(' ')}>
      {!effectiveHideHeader && <header className={[
        classes.header,
        layoutStyles.shellHeader,
      ].filter(Boolean).join(' ')} data-game-shell-header data-game-shell-frame>
        {inMatch
          ? <span className={classes.brand} data-game-brand>{canonicalBrand()}</span>
          : <Link
            to={basePath}
            className={classes.brandLink ?? classes.brand}
            data-game-brand
            aria-label={labels.home}
          >{canonicalBrand()}</Link>}
        <span className={classes.divider} data-game-shell-divider />
        <span className={classes.breadcrumb} data-game-shell-breadcrumb>
          {renderBreadcrumb(title)}
        </span>
        <div className={classes.tools} data-game-shell-tools>
          <GameMusicControl />
          {environmentLabel && <span className={classes.environment}
            data-game-shell-environment><i />{environmentLabel}</span>}
          {!inMatch && <Link
            to="/"
            className={layoutStyles.platformHomeLink}
            data-game-shell-platform-home
            aria-label={labels.platformHome ?? '返回游戏首页'}
            title={labels.platformHome ?? '返回游戏首页'}
          >
            <Home size={18} strokeWidth={1.8} />
          </Link>}
          {tools}
          {profile && (inMatch
            ? <span className={classes.matchProfile} data-game-shell-profile
              aria-label={labels.currentPlayer}>{renderAvatar({
              ...profile,
              size: headerAvatarSize,
              location: 'header',
            })}</span>
            : <Link to={`${basePath}/me`} className={classes.profile}
              data-game-shell-profile>{renderAvatar({
              ...profile,
              size: headerAvatarSize,
              location: 'header',
            })}<span className={classes.profileName}>{renderProfileLabel(profile)}</span>{profileAccessory}</Link>)}
        </div>
      </header>}
      <main className={[
        classes.content,
        layoutStyles.shellContent,
        inMatch && config ? layoutStyles.focusedContent : '',
        compactMobileFooter ? layoutStyles.compactMobileFooter : '',
      ].filter(Boolean).join(' ')} ref={surface.ref} style={surface.size ? {
        '--game-surface-height': `${surface.size.height}px`, '--game-surface-width': `${surface.size.width}px`,
      } as CSSProperties : undefined} data-game-shell-content data-game-shell-frame>
        <GameSurfaceViewportContext.Provider value={surface.size ?? (inMatch && config
          ? { width: Math.min(viewport.width, 1700), height: Math.min(viewport.height, 1000) } : undefined)}>
          {children}
        </GameSurfaceViewportContext.Provider>
      </main>
    </div>
    {!inMatch && <nav className={[
      classes.mobileNav,
      layoutStyles.shellMobileNav,
    ].filter(Boolean).join(' ')} aria-label={labels.mobileNavigation} data-game-shell-mobile-navigation>
          {fixedNavigation.map(item => <NavLink
        end
        key={item.path}
        to={item.path}
        aria-label={item.title}
        className={({ isActive }) => isActive ? classes.active ?? '' : ''}
      >
        {item.mobileIcon ?? item.icon}<span>{item.mobileLabel ?? item.desktopLabel ?? item.title}</span>
      </NavLink>)}
    </nav>}
    {renderFeedback?.()}
  </div></GameUIProvider>;
}
