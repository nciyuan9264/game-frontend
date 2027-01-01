import { GameAppShell } from '@/components/GameUI/GameAppShell';
import { GameAvatar } from '@/components/GameUI/GameAvatar';
import { useMobileViewport } from '@/features/game-core/hooks/useMobileViewport';
import { useState, type ReactNode } from 'react';

import { Bot, Check, Route, Settings2 } from 'lucide-react';
import type { AuthProfile } from '@/features/game-core/api/auth';
import { useFugitivePreferences } from '../../hooks/useFugitivePreferences';
import { Brand, Modal } from '../Visual';
import styles from '../../styles.module.less';


export const fugitiveThemeClassName = styles.fugitiveRoot;
export const fugitiveDialogThemeClassName = styles.fugitiveDialogTheme;

export function FugitiveRoot({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`${styles.fugitiveRoot} ${className}`}>
    {children}
  </div>;
}

export function ProfileMonogram({
  profile,
  className = '',
  ai = false,
  size,
  desktopSize,
}: {
  profile?: Pick<AuthProfile, 'name'> & { avatar?: AuthProfile['avatar'] };
  className?: string;
  ai?: boolean;
  size?: number;
  desktopSize?: number;
}) {
  const value = Array.from(profile?.name.trim() || '追').slice(0, 1).join('');
  const { isMobile } = useMobileViewport();
  if (!isMobile) return <GameAvatar name={profile?.name || '追'} avatar={profile?.avatar}
    ai={ai} size={desktopSize ?? size ?? 40} className={`${className} profile-monogram ${ai ? 'ai-avatar' : ''}`}
    renderFallback={() => ai ? <Bot /> : value} />;
  return <span className={`${className} profile-monogram ${
    ai ? 'ai-avatar' : ''}`} data-fugitive-ai-avatar={ai || undefined}
    aria-hidden="true" style={size == null ? undefined : { width:size, height:size, boxSizing:'border-box' }}>
    {profile?.avatar
      ? <img src={profile.avatar} alt="" referrerPolicy="no-referrer" />
      : ai ? <Bot /> : value}
  </span>;
}

export function AppShell({
  children,
  title,
  profile,
  room = false,
  showRoomBack: _showRoomBack = room,
  compactMobileFooter = false,
}: {
  children: ReactNode;
  title: string;
  profile?: AuthProfile;
  room?: boolean;
  showRoomBack?: boolean;
  compactMobileFooter?: boolean;
}) {


  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const preferences = useFugitivePreferences();

  return <FugitiveRoot className={preferences.className}>
    <GameAppShell rootClassName="fugitive-game-shell" classes={{shell:'app-underlay',rail:'side-nav',monogram:'rail-logo',railBottom:'rail-bottom',header:'app-header',brand:'brand',brandLink:'brand',breadcrumb:'breadcrumb',divider:'header-line',profile:'header-profile',profileName:'header-profile-name',active:'active',mobileNav:'mobile-nav-wrap'}} basePath="/game/fugitive" title={title} profile={profile} navigation={[]} inMatch={room} compactMobileFooter={compactMobileFooter} renderMark={()=><Route size={28}/>} renderBrand={()=><Brand/>} renderAvatar={p=><ProfileMonogram profile={p} size={p.size}/>} railAccessory={<button type="button" aria-label="显示偏好" onClick={()=>setPreferencesOpen(true)}><Settings2 size={19}/></button>} labels={{home:'Fugitive 大厅',navigation:'Fugitive 导航',mobileNavigation:'Fugitive 手机导航',profile:'个人资料',currentPlayer:'当前玩家'}}>{children}</GameAppShell>
      {preferencesOpen && <Modal title="让行动更顺手。" kicker="DISPLAY PREFERENCES"
        onClose={() => setPreferencesOpen(false)}
        footer={<button className="button primary full" type="button"
          onClick={() => setPreferencesOpen(false)}>完成<Check size={16} /></button>}>
        <div className="preference-row"><div><h3>更清晰的文字</h3>
          <p>提高辅助文字对比度，牌桌同步生效。</p></div>
          <button type="button" role="switch" aria-label="更清晰的文字"
            aria-checked={preferences.contrast}
            className={`switch ${preferences.contrast ? 'on' : ''}`}
            onClick={() => preferences.setContrast(!preferences.contrast)}><span /></button>
        </div>
        <div className="preference-row"><div><h3>减少动效</h3>
          <p>关闭卡牌位移和装饰动画。</p></div>
          <button type="button" role="switch" aria-label="减少动效"
            aria-checked={preferences.reduced}
            className={`switch ${preferences.reduced ? 'on' : ''}`}
            onClick={() => preferences.setReduced(!preferences.reduced)}><span /></button>
        </div>
        <p className="notice">偏好只保存在当前浏览器。手牌、暗置路线和抽牌信息始终由服务端按身份隔离。</p>
      </Modal>}
  </FugitiveRoot>;
}
