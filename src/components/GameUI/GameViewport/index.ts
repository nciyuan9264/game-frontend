import { createContext, useContext, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';

const server = { width: 1024, height: 768, offsetTop: 0 };
let cached = server;
function read() {
  if (typeof window === 'undefined') return server;
  const visual = window.visualViewport;
  const height = visual && Math.abs(visual.scale - 1) < .01
    ? Math.min(window.innerHeight, visual.height) : window.innerHeight;
  const offsetTop = visual && Math.abs(visual.scale - 1) < .01 ? visual.offsetTop : 0;
  if (cached.width !== window.innerWidth || cached.height !== height || cached.offsetTop !== offsetTop)
    cached = { width: window.innerWidth, height, offsetTop };
  return cached;
}
function subscribe(notify: () => void) {
  const changed = () => { read(); notify(); };
  window.addEventListener('resize', changed);
  window.visualViewport?.addEventListener('resize', changed);
  window.visualViewport?.addEventListener('scroll', changed);
  return () => {
    window.removeEventListener('resize', changed);
    window.visualViewport?.removeEventListener('resize', changed);
    window.visualViewport?.removeEventListener('scroll', changed);
  };
}
export function useGameViewport() { return useSyncExternalStore(subscribe, read, () => server); }
let layoutCached = server;
let focusBaseline: { width: number; height: number } | undefined;
let layoutSubscribers = 0;
let revealFrame: number | undefined;
const adjustedOwners = new Map<HTMLElement, { value: string; priority: string; padding: number }>();
function editingField() {
  const node = document.activeElement;
  return node instanceof HTMLElement && node.matches('textarea,select,input:not([type="hidden"],[type="checkbox"],[type="radio"],[type="range"],[type="button"],[type="submit"],[type="reset"],[type="color"],[type="file"]),[contenteditable="true"]') ? node : undefined;
}
function touchLayout() { return window.innerWidth < 768 || typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches; }
function readLayout() {
  if (typeof window === 'undefined') return server;
  const visible = read();
  if (focusBaseline?.width !== visible.width || !touchLayout()) focusBaseline = undefined;
  if (!focusBaseline && touchLayout() && editingField()) focusBaseline = { width: visible.width, height: Math.max(visible.height, layoutCached.width === visible.width ? layoutCached.height : visible.height) };
  if (focusBaseline && !editingField() && focusBaseline.height - visible.height <= 80) focusBaseline = undefined;
  const height = focusBaseline && Math.abs((window.visualViewport?.scale ?? 1) - 1) < .01 ? focusBaseline.height : visible.height;
  if (layoutCached.width !== visible.width || layoutCached.height !== height || layoutCached.offsetTop !== visible.offsetTop)
    layoutCached = { ...visible, height };
  return layoutCached;
}
function restoreOwners() {
  for (const [owner, original] of adjustedOwners) {
    if (original.value) owner.style.setProperty('padding-bottom', original.value, original.priority);
    else owner.style.removeProperty('padding-bottom');
  }
  adjustedOwners.clear();
}
function revealEditingField() {
  const visible = read(), layout = readLayout(), field = editingField();
  if (!field || layout.height - visible.height <= 80) { if (layout.height - visible.height <= 80) restoreOwners(); return; }
  const owner = field.closest<HTMLElement>('[data-game-dialog-body],[data-game-mobile-scroll-owner],[data-game-scroll-region],[data-game-gallery]');
  if (!owner || !/auto|scroll/.test(getComputedStyle(owner).overflowY)) return;
  const bounds = owner.getBoundingClientRect(), bottom = Math.min(bounds.bottom - 12, visible.offsetTop + visible.height - 12), top = Math.max(bounds.top + 12, visible.offsetTop + 12);
  const inset = Math.max(0, bounds.bottom - visible.offsetTop - visible.height);
  if (inset) {
    let original = adjustedOwners.get(owner);
    if (!original) { original = { value: owner.style.getPropertyValue('padding-bottom'), priority: owner.style.getPropertyPriority('padding-bottom'), padding: parseFloat(getComputedStyle(owner).paddingBottom) || 0 }; adjustedOwners.set(owner, original); }
    owner.style.setProperty('padding-bottom', `${original.padding + inset}px`, 'important');
  }
  const rect = field.getBoundingClientRect();
  if (rect.bottom > bottom) owner.scrollTop += rect.bottom - bottom;
  else if (rect.top < top) owner.scrollTop -= top - rect.top;
}
function subscribeLayout(notify: () => void) {
  ++layoutSubscribers;
  let disposed = false;
  const changed = () => {
    if (disposed) return;
    readLayout(); notify();
    if (revealFrame != null) window.cancelAnimationFrame?.(revealFrame);
    if (typeof window.requestAnimationFrame === 'function') revealFrame = window.requestAnimationFrame(() => { revealFrame = undefined; revealEditingField(); });
  };
  const blurred = () => queueMicrotask(changed);
  window.addEventListener('resize', changed);
  window.visualViewport?.addEventListener('resize', changed);
  window.visualViewport?.addEventListener('scroll', changed);
  document.addEventListener('focusin', changed, true);
  document.addEventListener('focusout', blurred, true);
  return () => {
    disposed = true;
    window.removeEventListener('resize', changed);
    window.visualViewport?.removeEventListener('resize', changed);
    window.visualViewport?.removeEventListener('scroll', changed);
    document.removeEventListener('focusin', changed, true);
    document.removeEventListener('focusout', blurred, true);
    if (--layoutSubscribers === 0) { focusBaseline = undefined; restoreOwners(); if (revealFrame != null) window.cancelAnimationFrame?.(revealFrame); revealFrame = undefined; }
  };
}
/** Keep page geometry stable during touch editing; dialogs still use the real visible viewport. */
export function useGameLayoutViewport() { return useSyncExternalStore(subscribeLayout, readLayout, () => server); }
export const GameSurfaceViewportContext = createContext<{ width: number; height: number } | undefined>(undefined);
/** Measure the space allocated by the parent, including a bounded desktop frame. */
export function useGameElementSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<{ width: number; height: number }>();
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => {
      const css = getComputedStyle(node);
      const next = {
        width: node.clientWidth - (parseFloat(css.paddingLeft) || 0) - (parseFloat(css.paddingRight) || 0),
        height: node.clientHeight - (parseFloat(css.paddingTop) || 0) - (parseFloat(css.paddingBottom) || 0),
      };
      if (!next.width || !next.height) return;
      setSize(previous => previous?.width === next.width && previous?.height === next.height ? previous : next);
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
    observer?.observe(node);
    window.addEventListener('resize', measure);
    return () => { observer?.disconnect(); window.removeEventListener('resize', measure); };
  }, []);
  return { ref, size };
}
export function useGameSurfaceViewport() {
  const viewport = useGameViewport();
  const surface = useContext(GameSurfaceViewportContext);
  return surface ? { ...viewport, ...surface } : viewport;
}
export function viewportStyle(viewport: ReturnType<typeof useGameViewport>): CSSProperties & Record<`--game-visible-${string}`, string> {
  return { '--game-visible-height': `${viewport.height}px`, '--game-visible-top': `${viewport.offsetTop}px` };
}
