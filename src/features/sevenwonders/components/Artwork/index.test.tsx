import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { buildings, wonders } from '../../model/catalog';
import { BuildingCard, Cost, WonderCard } from './index';
describe('complete wonder illustration set', () => {
 it('renders all twelve wonders and distinct cells for the four added illustrations', () => {
  const view=render(<>{Object.values(wonders).map(wonder=><WonderCard key={wonder.id} wonder={wonder}/>)}</>);
  const art=view.container.querySelectorAll('[data-sw-artwork] image');expect(art.length).toBe(12);
  const extra=['mausoleum','circus-maximus','piraeus','zeus'].map(id=>view.container.querySelector(`[data-sw-artwork="${id}"]`)!);
  expect(extra.every(node=>node.querySelector('image')?.getAttribute('href')?.includes('wonders-extra'))).toBe(true);
  expect(new Set(extra.map(node=>node.querySelector('svg')?.getAttribute('viewBox'))).size).toBe(4);
 });
});
describe('building costs', () => {
 it('keeps printed resource and coin costs readable without opening a card', () => {
  const view=render(<Cost cost={[2,0,1,1,0]} coins={3}/>);
  expect(view.getByLabelText('3 金币 · 木材 2 · 黏土 1 · 玻璃 1').textContent).toBe('3211');
 });
 it('does not treat a building chain symbol as a confirmed free construction', () => {
  const card=Object.values(buildings).find(card=>card.chain&&card.cost.some(n=>n>0))!;
  const view=render(<BuildingCard card={card} age={card.age}/>);
  expect(view.container.querySelector('[data-sw-cost]')?.getAttribute('aria-label')).not.toBe('连锁免费');
  view.rerender(<BuildingCard card={card} age={card.age} chainFree/>);
  expect(view.getByLabelText('连锁免费').textContent).toBe('免费');
 });
});
