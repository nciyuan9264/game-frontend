import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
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
  const listboxId = useId();
  const selectedIndex = Math.max(0, options.findIndex(option => option.value === value));
  const selected = options[selectedIndex];
  const active = Math.min(activeIndex, Math.max(0, options.length - 1));
  const unavailable = disabled || options.length === 0;

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => { if (!rootRef.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  const openMenu = () => { if (!unavailable) { setActiveIndex(selectedIndex); setOpen(true); } };
  const choose = (nextValue: string) => { onChange(nextValue); setOpen(false); triggerRef.current?.focus(); };
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (unavailable) return;
    if (event.key === 'Escape' && open) { event.preventDefault(); setOpen(false); return; }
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

  return <div className={styles.select} ref={rootRef} data-open={open}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false); }}>
    <button type="button" ref={triggerRef} className={styles.trigger} role="combobox" aria-label={label}
      aria-haspopup="listbox" aria-expanded={open && !unavailable} aria-controls={listboxId}
      aria-activedescendant={open && !unavailable ? `${listboxId}-${active}` : undefined} disabled={unavailable}
      onClick={() => open ? setOpen(false) : openMenu()} onKeyDown={handleKeyDown}>
      <span>{selected?.label ?? '请选择'}</span><ChevronDown size={14} aria-hidden="true" />
    </button>
    {open && !unavailable && <ul id={listboxId} className={`${styles.menu} ${align === 'end' ? styles.menuEnd : ''}`} role="listbox" aria-label={`${label}选项`}>
      {options.map((option, index) => <li key={option.value} role="none">
        <button type="button" id={`${listboxId}-${index}`} role="option" aria-selected={option.value === value}
          className={styles.option} data-active={index === active} tabIndex={-1}
          onPointerMove={() => setActiveIndex(index)} onClick={() => choose(option.value)}>
          <span>{option.label}</span>{option.value === value && <Check size={14} aria-hidden="true" />}
        </button>
      </li>)}
    </ul>}
  </div>;
}
