import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { wonders } from '../../model/catalog';
import { WonderCard } from './index';
describe('complete wonder illustration set', () => {
 it('renders all twelve wonders and distinct cells for the four added illustrations', () => {
  const view=render(<>{Object.values(wonders).map(wonder=><WonderCard key={wonder.id} wonder={wonder}/>)}</>);
  const art=view.container.querySelectorAll('[data-sw-artwork] image');expect(art.length).toBe(12);
  const extra=['mausoleum','circus-maximus','piraeus','zeus'].map(id=>view.container.querySelector(`[data-sw-artwork="${id}"]`)!);
  expect(extra.every(node=>node.querySelector('image')?.getAttribute('href')?.includes('wonders-extra'))).toBe(true);
  expect(new Set(extra.map(node=>node.querySelector('svg')?.getAttribute('viewBox'))).size).toBe(4);
 });
});
