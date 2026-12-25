import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GameSelect } from '.';

afterEach(cleanup);
const options = [{ value: 'me', label: '工匠甲' }, { value: 'other', label: '工匠乙' }, { value: 'third', label: '工匠丙' }];
function Harness({ changed }: { changed: (value: string) => void }) {
  const [value, setValue] = useState('me');
  return <GameSelect value={value} options={options} onChange={next => { changed(next); setValue(next); }} label="查看工匠" align="end" />;
}

describe('GameSelect', () => {
  it('selects a player with the pointer and returns focus to the trigger', () => {
    const changed = vi.fn();
    render(<Harness changed={changed} />);
    const trigger = screen.getByRole('combobox', { name: '查看工匠' });
    fireEvent.click(trigger);
    expect(screen.getByRole('option', { name: '工匠甲' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.click(screen.getByRole('option', { name: '工匠乙' }));
    expect(changed).toHaveBeenCalledWith('other');
    expect(trigger.textContent).toBe('工匠乙');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('moves through players with arrow keys and commits with Enter', () => {
    const changed = vi.fn();
    render(<Harness changed={changed} />);
    const trigger = screen.getByRole('combobox');
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(trigger.getAttribute('aria-activedescendant')).toBe(screen.getByRole('option', { name: '工匠乙' }).id);
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(changed).toHaveBeenCalledWith('other');
    expect(trigger.textContent).toBe('工匠乙');
  });

  it('closes on Escape, Tab and outside pointer without changing the player', () => {
    const changed = vi.fn();
    render(<Harness changed={changed} />);
    const trigger = screen.getByRole('combobox');
    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: 'End' });
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: 'Tab' });
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.click(trigger);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(changed).not.toHaveBeenCalled();
    expect(trigger.textContent).toBe('工匠甲');
  });

  it('does not open an empty or disabled selector', () => {
    const changed = vi.fn();
    const { rerender } = render(<GameSelect value="" options={[]} onChange={changed} label="查看工匠" />);
    expect((screen.getByRole('combobox') as HTMLButtonElement).disabled).toBe(true);
    rerender(<GameSelect value="me" options={options} onChange={changed} label="查看工匠" disabled />);
    expect((screen.getByRole('combobox') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(changed).not.toHaveBeenCalled();
  });

  it('mounts the menu outside a dialog body that clips content', () => {
    render(<dialog open><div data-body style={{ overflow: 'hidden' }}><Harness changed={vi.fn()} /></div></dialog>);
    fireEvent.click(screen.getByRole('combobox'));
    expect(screen.getByRole('listbox').parentElement?.tagName).toBe('DIALOG');
    expect(screen.getByRole('listbox').closest('[data-body]')).toBeNull();
  });

  it('shows a placeholder for a missing value and does not reopen after disabling', () => {
    const change = vi.fn();
    const { rerender } = render(<GameSelect value="missing" options={options} onChange={change} label="选择玩家" />);
    expect(screen.getByRole('combobox').textContent).toContain('请选择');
    fireEvent.click(screen.getByRole('combobox'));
    rerender(<GameSelect value="missing" options={options} onChange={change} label="选择玩家" disabled />);
    expect(screen.queryByRole('listbox')).toBeNull();
    rerender(<GameSelect value="missing" options={options} onChange={change} label="选择玩家" />);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(change).not.toHaveBeenCalled();
  });
});
