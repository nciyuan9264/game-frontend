import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';

export const uiBaseline = JSON.parse(readFileSync(new URL('../../docs/game-ui-baseline.json', import.meta.url), 'utf8')) as {
  version: number; games: string[]; viewports: number[][]; iconExceptions: string[];
  gameplaySelectors: Record<string, string>;
  metrics: { desktopHeader: number; desktopBrandFont: number; iconCenterTolerance: number; avatarProportionTolerance: number };
};

export async function collectUiBaselineIssues(page: Page) {
  return page.evaluate(({ metrics, iconExceptions }) => {
    const issues: string[] = [];
    const roots = [...document.querySelectorAll<HTMLElement>('[data-game-shell], [data-game-dialog]')];
    const visible = (node: Element) => { const box = node.getBoundingClientRect(); return box.width > 0 && box.height > 0 && getComputedStyle(node).visibility !== 'hidden'; };
    if (document.documentElement.scrollWidth > innerWidth + 1) issues.push('document-overflow');
    for (const root of roots) {
      if (root.querySelector('select')) issues.push('native-select');
      for (const node of [root, ...root.querySelectorAll<HTMLElement>('*')]) {
        if (!visible(node)) continue;
        const css = getComputedStyle(node);
        if (/auto|scroll/.test(css.overflowX + css.overflowY) && (node.scrollHeight > node.clientHeight + 1 || node.scrollWidth > node.clientWidth + 1)) {
          const bar = getComputedStyle(node, '::-webkit-scrollbar');
          if (css.scrollbarWidth !== 'none' || (bar.display !== 'none' && parseFloat(bar.width) > 0)) issues.push('visible-scrollbar');
        }
      }
      for (const node of root.querySelectorAll<HTMLElement>('h1,h2,h3,button,a,span,label')) {
        if (!visible(node) || iconExceptions.some(selector => node.matches(selector) || node.closest(selector))) continue;
        const icons = [...node.children].filter(child => child.tagName.toLowerCase() === 'svg' && visible(child));
        const text = [...node.childNodes].filter(child => child.nodeName.toLowerCase() !== 'svg').map(child => child.textContent ?? '').join('');
        if (icons.length !== 1 || !/[a-zA-Z\u4e00-\u9fff]{2}/.test(text) || node.querySelector('input')) continue;
        const css = getComputedStyle(node);
        if (css.flexDirection === 'column') continue;
        if (!css.display.includes('flex') || css.alignItems !== 'center') issues.push('icon-row-layout:' + node.tagName + ':' + text.trim().slice(0, 24));
        const gap = parseFloat(css.columnGap);
        const minimumGap = node.closest('[data-game-room-preparation]') ? 2 : 3;
        if ((!Number.isFinite(gap) || gap < minimumGap) && css.justifyContent !== 'space-between') issues.push('icon-text-gap:' + text.trim().slice(0, 24));
      }
      for (const node of root.querySelectorAll<HTMLElement>('[data-game-icon-label]')) {
        const icon = node.querySelector(':scope > svg'), copy = node.querySelector(':scope > span');
        if (!icon || !copy || !visible(node)) continue;
        const a = icon.getBoundingClientRect(), b = copy.getBoundingClientRect();
        if (Math.abs(a.y + a.height / 2 - b.y - b.height / 2) > metrics.iconCenterTolerance) issues.push('icon-center');
        if (parseFloat(getComputedStyle(node).columnGap) < 8) issues.push('icon-label-gap');
      }
      for (const node of root.querySelectorAll<HTMLElement>('[data-game-avatar]')) {
        if (!visible(node)) continue;
        const box = node.getBoundingClientRect();
        if (Math.abs(box.width - box.height) > metrics.avatarProportionTolerance) issues.push('avatar-proportion');
      }
      for (const node of root.querySelectorAll<HTMLElement>('[data-game-icon-align="start"]')) {
        const icon = node.querySelector(':scope > svg'), copy = node.querySelector(':scope > span');
        if (!icon || !copy || !visible(node)) continue;
        const a = icon.getBoundingClientRect(), b = copy.getBoundingClientRect(), line = parseFloat(getComputedStyle(copy).lineHeight);
        if (Math.abs(a.y + a.height / 2 - b.y - line / 2) > metrics.iconCenterTolerance) issues.push('multiline-icon-align');
      }
    }
    if (innerWidth >= 768) {
      const header = document.querySelector('[data-game-shell-header]');
      if (header && Math.abs(header.getBoundingClientRect().height - metrics.desktopHeader) > 1) issues.push('desktop-header-height');
      const brand = document.querySelector('[data-game-brand] b');
      if (brand && parseFloat(getComputedStyle(brand).fontSize) !== metrics.desktopBrandFont) issues.push('desktop-brand-size');
    }
    for (const input of document.querySelectorAll<HTMLElement>('[data-game-lobby-search] input,[data-game-lobby-join] input')) {
      if (getComputedStyle(input).borderTopWidth !== '0px') issues.push('nested-input-border');
    }
    for (const control of document.querySelectorAll<HTMLElement>('[data-game-select-trigger]')) {
      if (visible(control) && control.getBoundingClientRect().height < (innerWidth < 768 ? 40 : 36)) issues.push('select-touch-size');
    }
    return [...new Set(issues)];
  }, uiBaseline);
}
