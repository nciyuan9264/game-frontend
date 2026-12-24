import type { CSSProperties } from 'react';
import { Award, Blocks, Coins, Cog, Feather, FlaskConical, FlaskRound, Globe2, Landmark, Link2, Mountain, Orbit, Scale, ScrollText, Shield, Sun, Trees, Triangle, Layers3, Sprout, Hammer, Building2, BookOpen } from 'lucide-react';
import coast from '../../assets/coast.webp';
import buildings from '../../assets/buildings.webp';
import one from '../../assets/wonders-one.webp';
import two from '../../assets/wonders-two.webp';
import type { Building, Wonder } from '../../model/types';
export const hero = coast;
export const bird = one;
export function TokenIcon({ id }: { id: string }) { const Icon = ({ agriculture:Sprout,architecture:Landmark,economy:Coins,law:Scale,masonry:Hammer,mathematics:Cog,philosophy:BookOpen,strategy:Shield,theology:Sun,urbanism:Building2 } as const)[id as 'law'] ?? Landmark; return <Icon size={20} aria-hidden />; }
export function wonderEffect(w: Wonder) { const special:Record<string,string>={library:'盒内进步三选一',discard:'免费建造一张弃牌',destroy_brown:'移除对方一张棕色建筑',destroy_grey:'移除对方一张灰色建筑'}; return [w.points>0&&`${w.points} 分`,w.gain>0&&`${w.gain} 金币`,w.loss>0&&`对方失去 ${w.loss} 金币`,w.shields>0&&`${w.shields} 面盾牌`,w.again&&'再行动一次',w.flex?.length&&'每回合任选一份资源',special[w.special]].filter(Boolean).join(' · '); }
const resources = [Trees, Mountain, Blocks, FlaskRound, ScrollText];
export function ResourceIcon({ index, size = 16 }: { index: number; size?: number }) { const Icon = resources[index] ?? Landmark; return <Icon size={size} aria-hidden />; }
export function ScienceIcon({ symbol, size = 18 }: { symbol: string; size?: number }) { const Icon = ({ quill: Feather, wheel: Cog, mortar: FlaskConical, sundial: Sun, compass: Triangle, globe: Globe2, astrolabe: Orbit, law: Scale } as const)[symbol as 'quill'] ?? Landmark; return <Icon size={size} aria-hidden />; }
export function Artwork({ index, wonder = false }: { index: number; wonder?: boolean }) {
 const n = wonder ? 2 : 4; const i = wonder ? index % 4 : index; const src = wonder ? index < 4 ? one : two : buildings;
 if (index < 0) return <div className="sw-art sw-art-symbol"><Landmark size={32} /></div>;
 return <div className="sw-art" aria-hidden style={{ backgroundImage: `url(${src})`, backgroundSize: `${n * 100}% 200%`, backgroundPosition: `${(i % n) * 100 / (n - 1)}% ${Math.floor(i / n) * 100}%` } as CSSProperties} />;
}
export function Cost({ cost, coins = 0 }: { cost: number[]; coins?: number }) { return <span className="sw-cost">{coins > 0 && <span><Coins size={13} />{coins}</span>}{cost.map((n, i) => n > 0 && <span key={i}><ResourceIcon index={i} size={13} />{n}</span>)}{coins === 0 && cost.every(n => !n) && <span>免费</span>}</span>; }
export function BuildingCard({ card, age, back = false }: { card?: Building; age: number; back?: boolean }) {
 if (back || !card) return <div className="sw-building sw-card-back"><Landmark size={24} /><b>{['','I','II','III'][age]}</b><small>7 WONDERS DUEL</small></div>;
 return <div className={`sw-building sw-kind-${card.kind}`}><div className="sw-card-top"><Cost cost={card.cost} coins={card.coins} /><span>{card.points > 0 && <><Award size={13} />{card.points}</>}{card.shields > 0 && <><Shield size={13} />{card.shields}</>}{card.science && <ScienceIcon symbol={card.science} size={15} />}{card.gain>0&&<><Coins size={13}/>{card.gain}</>}{!!card.flex?.length&&<Layers3 size={13}/>}{!!card.discount?.length&&<><Coins size={13}/>1</>}{card.guild&&<Award size={13}/>}{card.production.map((n,i) => n>0 && <span key={i}><ResourceIcon index={i} size={13} />{n}</span>)}</span></div><Artwork index={card.art} /><div className="sw-card-caption"><strong>{card.name}</strong>{card.chain && <Link2 size={12} />}<small>{card.english}</small></div></div>;
}
export function WonderCard({ wonder, built = false }: { wonder: Wonder; built?: boolean }) { return <div className="sw-wonder"><Artwork index={wonder.art} wonder /><div><b>{wonder.name}</b><span>{built ? '已建成' : wonderEffect(wonder)}</span></div></div>; }
