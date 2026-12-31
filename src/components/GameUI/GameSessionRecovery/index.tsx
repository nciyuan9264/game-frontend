import { RefreshCw } from 'lucide-react';
import { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ConnectionStatus } from '@/features/game-core/hooks/useGameConnection';
import { ActionButton } from '../ActionButton';
import { GameSessionTerminal } from '../GameSessionTerminal';
import styles from './index.module.less';

export interface GameSessionRecoveryProps {
  connection: { status: ConnectionStatus; attempt: number; retry: () => void };
  feedback?: string;
}

export function GameSessionReconnectState({ onRetry, onLeave }: { onRetry: () => void; onLeave: () => void }) {
  return <GameSessionTerminal title="连接暂时中断" message="暂时没有收到房间画面，请重新连接，或返回大厅稍后进入。"
    eyebrow="SESSION RECOVERY" retryLabel="重新连接" onRetry={onRetry} onLeave={onLeave} />;
}

export function GameSessionRecovery({ connection, feedback }: GameSessionRecoveryProps) {
  const recovering = connection.status !== 'connected';
  const visible = recovering || !!feedback;
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);
  const [dialogTop, setDialogTop] = useState(14);
  useLayoutEffect(() => {
    if (!visible) return;
    let watched: Element | null = null;
    const resize = new ResizeObserver(() => update());
    const update = () => {
      const active = Array.from(document.querySelectorAll<HTMLDialogElement>('dialog[open]')).at(-1) ?? null;
      const header = active?.querySelector('[data-game-dialog-header], header') ?? null;
      setDialog(active);
      setDialogTop(active && header ? header.getBoundingClientRect().bottom - active.getBoundingClientRect().top + 8 : 14);
      if (watched !== header) {
        resize.disconnect();
        if (header) resize.observe(header);
        watched = header;
      }
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
    return () => { observer.disconnect(); resize.disconnect(); };
  }, [visible]);
  if (!visible) return null;
  const notice = <aside className={`${styles.notice} ${dialog ? styles.inDialog : ''}`} data-game-session-recovery
    role={recovering ? 'status' : 'alert'} aria-live="polite" style={dialog ? { top: dialogTop } : undefined}>
    <div className={styles.copy}>
      <strong>{recovering
        ? connection.status === 'disconnected' ? '连接暂时中断'
          : `正在恢复连接（${connection.attempt} / 5）…`
        : feedback}</strong>
      {recovering && <span>{dialog ? '当前画面只读' : '当前画面只读，恢复后继续操作。'}</span>}
    </div>
    {connection.status === 'disconnected' && <ActionButton className={styles.retry}
      onClick={connection.retry}><RefreshCw size={16} />重新连接</ActionButton>}
  </aside>;
  return dialog ? createPortal(notice, dialog) : notice;
}
