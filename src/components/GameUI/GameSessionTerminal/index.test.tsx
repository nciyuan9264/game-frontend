import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { GameSessionTerminal } from './index';
afterEach(cleanup);
describe('terminal session actions', () => {
 it('offers only leaving when the session is taken over', () => {
  const leave=vi.fn();render(<GameSessionTerminal title="已在其他设备接管" message="此设备已停止操作。" onLeave={leave} />);
  expect(screen.getByRole('alert')).toBeTruthy();expect(screen.queryByRole('button',{name:'重新验证'})).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'返回大厅'}));expect(leave).toHaveBeenCalledOnce();
 });
 it('retains an explicit retry for recoverable target failures', () => {
  const retry=vi.fn();render(<GameSessionTerminal title="无法确认当前对局" message="请重试。" onLeave={()=>{}} onRetry={retry} />);
  fireEvent.click(screen.getByRole('button',{name:'重新验证'}));expect(retry).toHaveBeenCalledOnce();
 });
});
