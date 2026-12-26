import { useEffect, useState, type ReactNode } from 'react';
import { AlertCircle, Check, Copy, Info, LoaderCircle } from 'lucide-react';
import type { GameUIID } from '@/features/game-core/ui/types';
import { useClipboardCopy } from '@/features/game-core/hooks/useClipboardCopy';
import { ActionButton } from '../ActionButton';
import { GameIconLabel } from '../GameIconLabel';
import { ResponsiveDialog } from '../ResponsiveDialog';
import styles from './index.module.less';

export type RoomVisibility = 'public' | 'private';

export interface GameRoomSettingsDialogProps {
  roomID: string;
  visibility: RoomVisibility;
  onVisibilityChange: (value: RoomVisibility) => boolean;
  enabled: boolean;
  feedback?: string;
  fields?: ReactNode;
  hint?: ReactNode;
  onClose: () => void;
  themeClassName?: string;
  gameType?: GameUIID;
}

export function GameRoomSettingsDialog({
  roomID,
  visibility,
  onVisibilityChange,
  enabled,
  feedback,
  fields,
  hint,
  onClose,
  themeClassName,
  gameType,
}: GameRoomSettingsDialogProps) {
  const [requested, setRequested] = useState<RoomVisibility>();
  const [state, setState] = useState<'idle' | 'pending' | 'saved' | 'error'>('idle');
  const [copyError, setCopyError] = useState(false);
  const clipboard = useClipboardCopy();
  const pending = requested !== undefined;
  const checked = (requested ?? visibility) === 'public';
  const copied = clipboard.copiedValue === roomID;

  useEffect(() => {
    if (requested && visibility === requested) {
      setRequested(undefined);
      setState('saved');
    } else if (requested && enabled && feedback) {
      setRequested(undefined);
      setState('error');
    }
  }, [enabled, feedback, requested, visibility]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(clipboard.reset, 2500);
    return () => window.clearTimeout(timer);
  }, [clipboard.reset, copied]);

  const toggle = () => {
    if (!enabled || pending) return;
    const next = visibility === 'public' ? 'private' : 'public';
    setRequested(next);
    setState('pending');
    setCopyError(false);
    clipboard.reset();
    try {
      if (!onVisibilityChange(next)) {
        setRequested(undefined);
        setState('error');
      }
    } catch {
      setRequested(undefined);
      setState('error');
    }
  };

  const error = state === 'error' || copyError;
  const message = pending ? '正在更新设置…'
    : state === 'error' ? '设置未更新，请重试'
      : copyError ? '复制未成功，请稍后重试'
        : copied ? '房间号已复制'
          : state === 'saved' ? '更改已生效'
            : !enabled ? '连接恢复后可修改设置'
              : '更改立即生效，无需保存';

  return <ResponsiveDialog title="房间设置" onClose={onClose}
    gameType={gameType} themeClassName={themeClassName} className={styles.dialog}
    footer={<ActionButton variant="primary" onClick={onClose}>完成</ActionButton>}>
    <div className={styles.settings} data-game-room-settings>
      <button type="button" role="switch" aria-label="在大厅展示"
        aria-checked={checked} aria-busy={pending || undefined}
        disabled={!enabled || pending} onClick={toggle} className={styles.toggle}>
        <span className={styles.copy}><b>在大厅展示</b>
          <small>其他人可以在大厅找到并加入此房间。</small></span>
        <span className={styles.track} data-checked={checked} aria-hidden="true"><i /></span>
      </button>
      <div role={error ? 'alert' : 'status'} aria-live="polite"
        className={`${styles.status} ${error ? styles.error : ''}`}>
        <GameIconLabel icon={pending ? <LoaderCircle size={14} className={styles.loader} />
          : error ? <AlertCircle size={14} /> : !enabled && state === 'idle' ? <Info size={14} /> : <Check size={14} />}>
          {message}
        </GameIconLabel>
      </div>
      <div className={styles.note}><Info size={14} aria-hidden="true" />
        <span>关闭展示后，获得完整房间号的人仍可加入。</span></div>
      {fields && <section className={styles.fields}>{fields}{hint && <p>{hint}</p>}</section>}
      <div className={styles.roomCode}>
        <span>房间号</span><code title={roomID}>{roomID}</code>
        <button type="button" aria-label={copied ? '房间号已复制' : '复制房间号'}
          onClick={() => { void clipboard.copy(roomID).then(ok => setCopyError(!ok)); }}>
          {copied ? <Check size={18} /> : <Copy size={18} />}
        </button>
      </div>
    </div>
  </ResponsiveDialog>;
}
