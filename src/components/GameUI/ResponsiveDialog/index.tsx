import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { GameMusicControl } from '../GameAudio/GameMusicControl';
import { ClickFeedback } from '../ClickFeedback';
import rootStyles from '../styles/root.module.less';
import styles from './index.module.less';
import { useGameUI } from '@/features/game-core/ui/context';
import { getGameUIConfig, gameThemeStyle } from '@/features/game-core/ui/registry';
import type { GameUIID } from '@/features/game-core/ui/types';
import { useGameViewport, viewportStyle } from '../GameViewport';

export interface ResponsiveDialogProps {
  title: string;
  eyebrow?: string;
  children: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  dismissible?: boolean;
  wide?: boolean;
  className?: string;
  themeClassName?: string;
  placement?: 'adaptive' | 'bottom' | 'center';
  gameType?: GameUIID;
  contentLayout?: 'default' | 'stack';
  contentSizing?: 'content' | 'stable';
  contentKey?: string;
  hideMusicControl?: boolean;
}

export function ResponsiveDialog({
  title,
  eyebrow,
  children,
  footer,
  onClose,
  dismissible = true,
  wide,
  className = '',
  themeClassName = '',
  placement = 'adaptive',
  gameType,
  contentLayout = 'default',
  contentSizing = 'content',
  contentKey,
  hideMusicControl = false,
}: ResponsiveDialogProps) {
  const context = useGameUI();
  const viewport = useGameViewport();
  const config = gameType ? getGameUIConfig(gameType) : context;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const previous = document.activeElement;
    if (dialog && typeof dialog.showModal === 'function') dialog.showModal();
    else dialog?.setAttribute('open', '');
    dialog?.focus({ preventScroll: true });
    return () => {
      if (dialog?.open && typeof dialog.close === 'function') dialog.close();
      else dialog?.removeAttribute('open');
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || contentSizing !== 'stable') return;
    dialog.style.removeProperty('--game-dialog-stable-height');
    const height = dialog.getBoundingClientRect().height;
    if (height > 0) dialog.style.setProperty('--game-dialog-stable-height', `${height}px`);
  }, [contentSizing, viewport.width, viewport.height]);

  useLayoutEffect(() => {
    if (contentKey) {
      const body = dialogRef.current?.querySelector<HTMLElement>('[data-game-dialog-body]');
      if (body) body.scrollTop = 0;
    }
  }, [contentKey]);

  return <dialog ref={dialogRef} aria-labelledby={titleId} tabIndex={-1} data-game-dialog data-game-dialog-placement={placement} data-game-dialog-content-layout={contentLayout} data-game-dialog-sizing={contentSizing}
    style={{...config ? gameThemeStyle(config) : {}, ...viewportStyle(viewport)}}
    onClick={event => {
      if (!dismissible || event.target !== event.currentTarget) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
    }}
    className={`${rootStyles.root} ${themeClassName} ${styles.dialog} ${wide ? styles.wide : ''} ${className}`}
    onKeyDown={event => {
      if (event.key === 'Escape' && !event.defaultPrevented && dismissible) {
        event.preventDefault(); closeRef.current();
      }
    }}
    onCancel={event => {
      event.preventDefault();
      if (dismissible) closeRef.current();
    }}>
    <header className={styles.header} data-game-dialog-header>
      <div>{eyebrow && <small>{eyebrow}</small>}<h2 id={titleId}>{title}</h2></div>
      {dismissible && <button type="button" aria-label="关闭面板"
        onClick={onClose}><X size={21} /></button>}
      {!hideMusicControl && config && dismissible && <GameMusicControl />}
    </header>
    <div className={styles.body} data-game-dialog-body data-game-dialog-content-layout={contentLayout}>{children}</div>
    {footer && <footer className={styles.footer} data-game-dialog-footer>{footer}</footer>}
    <ClickFeedback scopeRef={dialogRef} playSound={false} className={styles.feedbackLayer} />
  </dialog>;
}
