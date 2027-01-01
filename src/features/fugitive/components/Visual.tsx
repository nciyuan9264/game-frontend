import { ResponsiveDialog } from '@/components/GameUI/ResponsiveDialog';
import { type CSSProperties, type ReactNode } from 'react';
import { ArrowUpRight, Flag, Footprints, Plane, Route } from 'lucide-react';
import hero from '../assets/hero.webp';
import people from '../assets/people.webp';
import scenes from '../assets/scenes.webp';
import { DECK_SOURCE_PAGE } from '../model/deck';
import type { Card, Role } from '../model/types';

export const ART = {
  hero,
  scenes,
  people,
};

export const roleName = (role: Role) =>
  role === 'fugitive' ? '逃亡者' : '追捕者';
export const pad = (value: number) => String(value).padStart(2, '0');

export function Brand({ small = false }: { small?: boolean }) {
  return <div className={`brand ${small ? 'brand-small' : ''}`} data-game-brand>
    <span className="brand-mark"><Route size={21} /></span>
    <span><b>FUGITIVE</b><small>逃 亡 者</small></span>
  </div>;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <span className="eyebrow">{children}</span>;
}

export function Scene({
  index = 0,
  className = '',
}: {
  index?: number;
  className?: string;
}) {
  return <span className={`scene-art ${className}`} aria-hidden="true"
    style={{ '--fugitive-scene-column': index % 3, '--fugitive-scene-row': Math.floor(index / 3) % 2 } as CSSProperties}>
    <span style={{
      backgroundImage: `url(${ART.scenes})`,
      backgroundPosition: `${index % 3 * 50}% ${Math.floor(index / 3) % 2 * 100}%`,
    }} />
    <img className="scene-image" data-fugitive-scene-image src={scenes} alt="" />
  </span>;
}

export function Portrait({
  role = 'fugitive',
  className = '',
}: {
  role?: Role;
  className?: string;
}) {
  return <span className={`portrait portrait-${role} ${className}`} aria-hidden="true">
    <img src={ART.people} alt="" />
  </span>;
}

export function Modal({title,kicker='FUGITIVE / FIELD NOTES',children,footer,onClose,className='',placement='adaptive'}:{title:string;kicker?:string;children:ReactNode;footer?:ReactNode;onClose:()=>void;className?:string;placement?:'adaptive'|'bottom'|'center'}) {return <ResponsiveDialog gameType="fugitive" title={title} eyebrow={kicker} footer={footer} onClose={onClose} className={className} placement={placement}>{children}</ResponsiveDialog>;}

const locations = [
  '消防后巷',
  '午夜餐馆',
  '河岸铁桥',
  '中央车站',
  '旧港仓库',
  '城外机场',
];

export function CardFace({
  card,
  compact = false,
  selected = false,
  onClick,
  disabled = false,
  tag = '',
}: {
  card: Card;
  compact?: boolean;
  selected?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  tag?: string;
}) {
  const index = card.number === 42
    ? 5
    : card.number === 0
      ? 0
      : Math.floor(card.number / 7) % 5;
  const content = <><div className="card-corner">
    <strong>{pad(card.number)}</strong>
    {card.number === 42
      ? <Plane size={17} />
      : card.number === 0
        ? <Flag size={15} />
        : <span><Footprints size={13} />+{card.sprint}</span>}
  </div><Scene index={index} /><div className="card-location">
    <span>{locations[index]}</span>
    <small>{card.number === 42
      ? 'ESCAPE'
      : card.number === 0 ? 'START' : 'HIDEOUT'}</small>
  </div>{tag && <span className="card-tag">{tag}</span>}</>;
  const className = `playing-card ${compact ? 'compact-card' : ''} `
    + `${selected ? 'selected' : ''} `
    + `${card.number === 42 ? 'escape-card' : ''}`;
  return onClick
    ? <button className={className} disabled={disabled}
        aria-label={`选择地点 ${card.number}`} data-click-sound="false"
        onClick={onClick}>{content}</button>
    : <div className={className}>{content}</div>;
}

export function CardBack() {
  return <div className="card-back"><div className="back-inner">
    <span className="back-brand">FUGITIVE</span>
    <Route size={35} strokeWidth={1} /><b>?</b>
    <span className="back-caption">未 知 地 点</span>
  </div></div>;
}

export function SourceLinks() {
  return <div className="source-links"><span>二版基础规则 · 不含 Shift</span>
    <a href="https://www.fowers.games/products/fugitive" target="_blank"
      rel="noreferrer">发行方介绍 <ArrowUpRight size={13} /></a>
    <a href={DECK_SOURCE_PAGE} target="_blank" rel="noreferrer">
      Fowers 数字试玩 <ArrowUpRight size={13} /></a>
  </div>;
}
