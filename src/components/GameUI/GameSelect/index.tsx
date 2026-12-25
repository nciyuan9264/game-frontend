import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import styles from './index.module.less';

export interface GameSelectOption { value: string; label: string }
export function GameSelect({ value, options, onChange, label, disabled = false, align = 'start' }: {
  value: string;
  options: readonly GameSelectOption[];
  onChange: (value: string) => void;
  label: string;
  disabled?: boolean;
  align?: 'start' | 'end';
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const [layer, setLayer] = useState<{ host: HTMLElement; style: CSSProperties; placement: string }>();
  const listboxId = useId();
  const selectedIndex = options.findIndex(option => option.value === value);
  const selected = options[selectedIndex];
  const active = Math.min(activeIndex, Math.max(0, options.length - 1));
  const unavailable = disabled || options.length === 0;

  useLayoutEffect(() => {
    if (!open || unavailable || !triggerRef.current || !rootRef.current) return;
    const trigger = triggerRef.current;
    const dialog = trigger.closest('dialog');
    const host = dialog ?? trigger.closest<HTMLElement>('[data-game-shell]') ?? document.body;
    const place = () => {
      const rect = trigger.getBoundingClientRect(), viewport = window.visualViewport;
      const visible = { left: viewport?.offsetLeft ?? 0, top: viewport?.offsetTop ?? 0,
        right: (viewport?.offsetLeft ?? 0) + (viewport?.width ?? window.innerWidth),
        bottom: (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight) };
      const bounds = dialog?.getBoundingClientRect();
      const leftBound = Math.max(visible.left, bounds?.left ?? visible.left) + 8;
      const rightBound = Math.min(visible.right, bounds?.right ?? visible.right) - 8;
      const topBound = Math.max(visible.top, bounds?.top ?? visible.top) + 8;
      const bottomBound = Math.min(visible.bottom, bounds?.bottom ?? visible.bottom) - 8;
      const width = Math.max(0, Math.min(Math.max(180, rect.width), 260, rightBound - leftBound));
      const below = Math.max(0, bottomBound - rect.bottom - 6), above = Math.max(0, rect.top - topBound - 6);
      const desiredHeight = Math.min(280, options.length * 40 + 10);
      const upward = below < Math.min(desiredHeight, 160) && above > below;
      const height = Math.min(desiredHeight, upward ? above : below);
      const left = Math.max(leftBound, Math.min(align === 'end' ? rect.right - width : rect.left, rightBound - width));
      const top = upward ? rect.top - height - 6 : rect.bottom + 6;
      setLayer({ host, placement: upward ? 'above' : 'below', style: { position: dialog ? 'absolute' : 'fixed',
        left: left - (bounds ? bounds.left + dialog!.clientLeft : 0),
        top: top - (bounds ? bounds.top + dialog!.clientTop : 0), width, maxHeight: height } });
    };
    place();
    window.addEventListener('resize', place); document.addEventListener('scroll', place, true);
    window.visualViewport?.addEventListener('resize', place);
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(place);
    observer?.observe(trigger);
    return () => { window.removeEventListener('resize', place); document.removeEventListener('scroll', place, true);
      window.visualViewport?.removeEventListener('resize', place); observer?.disconnect(); };
  }, [align, open, options.length, unavailable]);

  useEffect(() => { if (unavailable) setOpen(false); }, [unavailable]);
  useEffect(() => {
    if (!open) return;
    const menu = menuRef.current, option = menu?.querySelector<HTMLElement>('[data-active="true"]');
    if (!menu || !option) return;
    const bounds = menu.getBoundingClientRect(), rect = option.getBoundingClientRect();
    if (rect.top < bounds.top + 4) menu.scrollTop -= bounds.top + 4 - rect.top;
    else if (rect.bottom > bounds.bottom - 4) menu.scrollTop += rect.bottom - bounds.bottom + 4;
  }, [active, layer, open]);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => { if (!rootRef.current?.contains(event.target as Node) && !menuRef.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  const openMenu = () => { if (!unavailable) { setActiveIndex(Math.max(0, selectedIndex)); setOpen(true); } };
  const choose = (nextValue: string) => { onChange(nextValue); setOpen(false); triggerRef.current?.focus({ preventScroll: true }); };
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (unavailable) return;
    if (event.key === 'Escape' && open) { event.preventDefault(); event.stopPropagation(); setOpen(false); return; }
    if (event.key === 'Tab') { setOpen(false); return; }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) { openMenu(); return; }
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((active + direction + options.length) % options.length);
    } else if (open && (event.key === 'Home' || event.key === 'End')) {
      event.preventDefault(); setActiveIndex(event.key === 'Home' ? 0 : options.length - 1);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault(); if (open) choose(options[active].value); else openMenu();
    }
  };

  return <div className={styles.select} ref={rootRef} data-open={open} data-game-select
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node) && !menuRef.current?.contains(event.relatedTarget as Node)) setOpen(false); }}>
    <button type="button" ref={triggerRef} className={styles.trigger} role="combobox" aria-label={label} data-game-select-trigger
      aria-haspopup="listbox" aria-expanded={open && !unavailable} aria-controls={listboxId}
      aria-activedescendant={open && !unavailable ? `${listboxId}-${active}` : undefined} disabled={unavailable}
      onClick={() => open ? setOpen(false) : openMenu()} onKeyDown={handleKeyDown}>
      <span>{selected?.label ?? '请选择'}</span><ChevronDown size={14} aria-hidden="true" />
    </button>
    {open && !unavailable && layer && createPortal(<ul ref={menuRef} id={listboxId} className={styles.menu} style={layer.style}
      role="listbox" aria-label={`${label}选项`} data-game-select-menu data-placement={layer.placement}>
      {options.map((option, index) => <li key={option.value} role="none">
        <button type="button" id={`${listboxId}-${index}`} role="option" aria-selected={option.value === value}
          className={styles.option} data-active={index === active} tabIndex={-1}
          onMouseDown={event => event.preventDefault()} onPointerMove={() => setActiveIndex(index)} onClick={() => choose(option.value)}>
          <span>{option.label}</span>{option.value === value && <Check size={14} aria-hidden="true" />}
        </button>
      </li>)}
    </ul>, layer.host)}
  </div>;
}
