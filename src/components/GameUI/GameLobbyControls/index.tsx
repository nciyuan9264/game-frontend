import { useEffect, useRef, type ReactNode } from 'react';
import { ArrowRight, KeyRound, Search, ShieldCheck, UserRound, Users, X } from 'lucide-react';
import { roomEntry, roomOwnerProfile, type LobbyRoomLike } from '@/features/game-core/model/room';
import { ActionButton } from '../ActionButton';
import { GameAvatar } from '../GameAvatar';
import { GameTabs } from '../GameTabs';
import { Feedback } from '../Panel';
import { ResponsiveDialog } from '../ResponsiveDialog';
import styles from './index.module.less';

export function GameLobbyTabs<T extends string>({ items, value, onChange, className = '' }: {
  items: readonly { value: T; label: ReactNode }[]; value: T; onChange: (value: T) => void; className?: string;
}) {
  return <GameTabs items={items} value={value} onChange={onChange} ariaLabel="房间状态"
    className={`${styles.tabs} ${className}`} activeClassName={styles.activeTab}
    getItemProps={() => ({ 'data-click-sound': 'tab' })} />;
}

export function GameLobbySearch({ value, onChange, className = '' }: {
  value: string; onChange: (value: string) => void; className?: string;
}) {
  return <label className={`${styles.search} ${className}`} data-game-lobby-search>
    <Search size={16} />
    <input aria-label="搜索房间号或房主" placeholder="搜索房间号 / 房主" value={value}
      onChange={event => onChange(event.target.value)} onKeyDown={event => { if (event.key === 'Escape') onChange(''); }}
      autoCapitalize="off" autoCorrect="off" spellCheck={false} />
    {value && <button type="button" aria-label="清除搜索" onClick={() => onChange('')}><X size={15} /></button>}
  </label>;
}

export function GameLobbyJoin({ code, onCodeChange, onFind, title = '朋友已经开好房间？',
  description = '输入完整房间号，找到朋友的桌。', className = '', mobile = false }: {
  code: string; onCodeChange: (value: string) => void; onFind: () => void;
  title?: ReactNode; description?: ReactNode; className?: string; mobile?: boolean;
}) {
  return <section className={`${styles.join} ${className}`} data-game-lobby-join data-game-mobile-lobby-join={mobile || undefined}>
    <h3><KeyRound size={18} />{title}</h3>{description && <p>{description}</p>}
    <form onSubmit={event => { event.preventDefault(); if (code.trim()) onFind(); }}>
      <input aria-label="查找房间号" placeholder="输入完整房间号" value={code} onChange={event => onCodeChange(event.target.value)}
        autoCapitalize="off" autoCorrect="off" spellCheck={false} />
      <button type="submit" aria-label="查找房间" disabled={!code.trim()}><ArrowRight size={19} /></button>
    </form>
  </section>;
}

export function GameLobbyNoResults({ onReset, className = '' }: { onReset: () => void; className?: string }) {
  return <div className={`${styles.noResults} ${className}`} data-game-lobby-no-results><Search size={34} />
    <h3>没有匹配的房间</h3><p>调整搜索或状态筛选；私密房间请通过完整房间号查找。</p>
    <ActionButton onClick={onReset}>清除筛选</ActionButton>
  </div>;
}

export function GameRoomLookupDialog({ code, onCodeChange, room, userID, pending, error, onFind, onEnter, onClose,
  themeClassName, renderAvatar }: {
  code: string; onCodeChange: (value: string) => void; room?: LobbyRoomLike; userID: string;
  pending: boolean; error?: string; onFind: () => void; onEnter: () => void; onClose: () => void;
  themeClassName?: string; renderAvatar?: (name: string, avatar?: string) => ReactNode;
}) {
  const entry = room ? room.status === 'closed' ? { allowed: false, label: '已关闭' } : roomEntry(room, { userID }) : undefined;
  const owner = room && roomOwnerProfile(room);
  const resultRef = useRef<HTMLElement>(null);
  useEffect(() => { if (room) resultRef.current?.scrollIntoView?.({ block: 'nearest' }); }, [room]);
  return <ResponsiveDialog title="通过房间号加入" eyebrow="FIND YOUR FRIENDS' TABLE" themeClassName={themeClassName} onClose={onClose}
    footer={<><ActionButton onClick={onClose}>取消</ActionButton>
      <ActionButton variant="primary" type={room ? 'button' : 'submit'} form={room ? undefined : 'game-room-lookup'}
        pending={pending} disabled={!code.trim() || !!entry && !entry.allowed} onClick={() => { if (room && entry?.allowed) onEnter(); }}>
        {entry?.label ?? '查找房间'}<ArrowRight size={16} />
      </ActionButton></>}>
    <form id="game-room-lookup" className={styles.lookupForm} onSubmit={event => { event.preventDefault(); if (code.trim()) onFind(); }}>
      {!room && <span className={styles.emblem}><KeyRound size={28} /></span>}
      <label>房间号<input aria-label="房间号" placeholder="输入完整房间号" value={code}
        onChange={event => onCodeChange(event.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} /></label>
    </form>
    {pending && <p className={styles.lookupState} role="status">正在查找房间…</p>}
    {error && <Feedback error>{error}</Feedback>}
    <div className={styles.lookupHint}><ShieldCheck size={16} /><span>私密房间也可使用完整房间号查找。找到房间后，再确认进入。</span></div>
    {room && owner && <article ref={resultRef} className={styles.lookupResult} data-game-room-lookup-result>
      <header><div><small>房间号</small><h3>{room.roomID}</h3></div><span>{room.status === 'match' ? '准备中' : room.status === 'closed' ? '已关闭' : room.status === 'end' ? '已结束' : '对局中'}</span></header>
      <div className={styles.lookupOwner}>{renderAvatar?.(owner.name, owner.avatar) ?? <GameAvatar name={owner.name} avatar={owner.avatar} size={36} renderFallback={() => <UserRound size={18} />} />}<strong>{owner.name}</strong></div>
      <footer><span><Users size={15} />{room.roomPlayer.length} / {room.maxPlayers} 人</span><span>{room.visibility === 'private' ? '私密房间' : '公开房间'}</span></footer>
    </article>}
  </ResponsiveDialog>;
}
