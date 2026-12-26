import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { GameScrollRegion } from '@/components/GameUI/GameScrollRegion';
import { PlayerAvatar } from '../AppShell';

export interface YahtzeeRailPlayer {
  id: string;
  name: string;
  avatar?: string;
  ai?: boolean;
  total: number;
  filled: number;
}

export function PlayerRail({ players, ownID, currentID, density, reduced, onOpen }: {
  players: readonly YahtzeeRailPlayer[];
  ownID: string;
  currentID: string;
  density: 'tall' | 'regular' | 'compact';
  reduced: boolean;
  onOpen: (id: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef({ down: false, start: 0, left: 0, moved: false });
  const [position, setPosition] = useState({ previous: false, next: false, first: 1, last: players.length });
  const ids = players.map(player => player.id).join(':');
  const getRail = useCallback(() => root.current?.querySelector<HTMLElement>('[data-yz-player-rail]'), []);
  const update = useCallback(() => {
    const rail = root.current?.querySelector<HTMLElement>('[data-yz-player-rail]');
    if (!rail) return;
    const bounds = rail.getBoundingClientRect();
    const cards = [...rail.querySelectorAll<HTMLElement>('[data-yz-player]')];
    const fullyVisible = cards.flatMap((card, index) => {
      const rect = card.getBoundingClientRect();
      return rect.left >= bounds.left + 7 && rect.right <= bounds.right - 7 ? [index] : [];
    });
    const visible = fullyVisible.length ? fullyVisible : cards.flatMap((card, index) => {
      const rect = card.getBoundingClientRect();
      return rect.right > bounds.left + 14 && rect.left < bounds.right - 14 ? [index] : [];
    });
    const next = { previous: rail.scrollLeft > 3, next: rail.scrollWidth - rail.clientWidth - rail.scrollLeft > 3,
      first: (visible[0] ?? 0) + 1, last: (visible.at(-1) ?? 0) + 1 };
    setPosition(old => Object.keys(next).every(key => old[key as keyof typeof old] === next[key as keyof typeof next]) ? old : next);
  }, []);

  useEffect(() => {
    const rail = getRail();
    if (!rail) return;
    update();
    const observer = new ResizeObserver(update);
    observer.observe(rail);
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const next = Math.max(0, Math.min(rail.scrollWidth - rail.clientWidth, rail.scrollLeft + event.deltaY));
      if (Math.abs(next - rail.scrollLeft) > 1) { event.preventDefault(); rail.scrollLeft = next; }
    };
    rail.addEventListener('wheel', wheel, { passive: false });
    return () => { observer.disconnect(); rail.removeEventListener('wheel', wheel); };
  }, [getRail, ids, update]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const rail = getRail();
      const card = rail && [...rail.querySelectorAll<HTMLElement>('[data-yz-player]')].find(node => node.dataset.yzPlayer === currentID);
      if (!rail || !card) return;
      const bounds = rail.getBoundingClientRect(), rect = card.getBoundingClientRect();
      const target = rail.scrollLeft + rect.left - bounds.left - (bounds.width - rect.width) / 2;
      rail.scrollTo({ left: Math.max(0, Math.min(target, rail.scrollWidth - rail.clientWidth)), behavior: reduced ? 'auto' : 'smooth' });
      update();
    });
    return () => cancelAnimationFrame(frame);
  }, [currentID, getRail, ids, reduced, update]);

  const move = (direction: number) => {
    const rail = getRail();
    if (!rail) return;
    const maximum = rail.scrollWidth - rail.clientWidth;
    let next = Math.max(0, Math.min(maximum, rail.scrollLeft + direction * rail.clientWidth));
    if (next < 24) next = 0;
    if (maximum - next < 24) next = maximum;
    rail.scrollTo({ left: next, behavior: reduced ? 'auto' : 'smooth' });
  };
  const browsable = position.previous || position.next;

  return <div ref={root} className="yz-player-section" data-yz-player-count={players.length}>
    <div className="yz-player-rail-wrap">
      <GameScrollRegion name="yahtzee-players" axis="x" className="yz-players" data-yz-player-rail data-yz-player-count={players.length} data-yz-scrollable={browsable}
        aria-label="玩家列表，可左右滑动" onScroll={update}
        onKeyDown={event => { if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1); } }}
        onPointerDown={event => { if (event.pointerType === 'mouse' && event.button === 0) drag.current = { down: true, start: event.clientX, left: event.currentTarget.scrollLeft, moved: false }; }}
        onPointerMove={event => {
          if (!drag.current.down || !browsable) return;
          const distance = event.clientX - drag.current.start;
          if (Math.abs(distance) > 5) { drag.current.moved = true; event.currentTarget.setPointerCapture(event.pointerId); event.currentTarget.scrollLeft = drag.current.left - distance; event.preventDefault(); }
        }}
        onPointerUp={event => { drag.current.down = false; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }}
        onPointerCancel={() => { drag.current.down = false; drag.current.moved = false; }}
        onClickCapture={event => { if (drag.current.moved) { event.preventDefault(); event.stopPropagation(); drag.current.moved = false; } }}>
        {players.map(player => <button key={player.id} type="button" data-yz-player={player.id} className={player.id === currentID ? 'yz-current' : ''}
          aria-current={player.id === currentID ? 'true' : undefined} aria-label={`查看玩家 ${player.name}`} onClick={() => onOpen(player.id)}>
          <span className="yz-player-top"><PlayerAvatar name={player.name} avatar={player.avatar} ai={player.ai} size={density === 'tall' ? 28 : 24} />
            <b title={player.name}>{player.name}</b>{player.id === ownID ? <em>你</em> : player.ai ? <em>AI</em> : null}</span>
          <span className="yz-player-bottom"><strong className="yz-player-score">{player.total}<small>分</small></strong>
            {player.id === currentID ? <small className="yz-player-acting">当前回合</small> : <small>{player.filled}/13 项</small>}</span>
          {players.length === 1 && <span className="yz-solo-mark">单人挑战</span>}
        </button>)}
      </GameScrollRegion>
      {position.next && <span className="yz-player-fade" aria-hidden="true" />}
    </div>
    {browsable && <div className="yz-player-browse"><span aria-live="polite">{position.first}–{position.last} / {players.length} 位玩家<span>左右滑动查看</span></span>
      <div><button type="button" aria-label="上一组玩家" disabled={!position.previous} onClick={() => move(-1)}><ChevronLeft size={16} /></button>
        <button type="button" aria-label="下一组玩家" disabled={!position.next} onClick={() => move(1)}><ChevronRight size={16} /></button></div></div>}
  </div>;
}
