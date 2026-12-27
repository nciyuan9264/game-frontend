import { Award, Blocks, Coins, Cog, Feather, FlaskConical, FlaskRound, Globe2, Landmark, Link2, Mountain, Orbit, Scale, ScrollText, Shield, Sun, Trees, Triangle, Layers3, Sprout, Hammer, Building2, BookOpen } from 'lucide-react';
import coast from '../../assets/coast.webp';
import buildings from '../../assets/buildings.webp';
import one from '../../assets/wonders-one.webp';
import two from '../../assets/wonders-two.webp';
import extra from '../../assets/wonders-extra.jpg';
import { resourceNames, type Building, type Wonder } from '../../model/types';
export const hero = coast;
export const bird = one;
export function TokenIcon({ id }: { id: string }) { const Icon = ({ agriculture:Sprout,architecture:Landmark,economy:Coins,law:Scale,masonry:Hammer,mathematics:Cog,philosophy:BookOpen,strategy:Shield,theology:Sun,urbanism:Building2 } as const)[id as 'law'] ?? Landmark; return <Icon size={20} aria-hidden />; }
export function wonderEffect(w: Wonder) { const special:Record<string,string>={library:'盒内进步三选一',discard:'免费建造一张弃牌',destroy_brown:'移除对方一张棕色建筑',destroy_grey:'移除对方一张灰色建筑'}; return [w.points>0&&`${w.points} 分`,w.gain>0&&`${w.gain} 金币`,w.loss>0&&`对方失去 ${w.loss} 金币`,w.shields>0&&`${w.shields} 面盾牌`,w.again&&'再行动一次',w.flex?.length&&`每回合从 ${w.flex.map(i=>resourceNames[i]).join(' / ')} 中任选一份资源`,special[w.special]].filter(Boolean).join(' · '); }
const resources = [Trees, Mountain, Blocks, FlaskRound, ScrollText];
export function ResourceIcon({ index, size = 16 }: { index: number; size?: number }) { const Icon = resources[index] ?? Landmark; return <Icon size={size} aria-hidden />; }
export function ScienceIcon({ symbol, size = 18 }: { symbol: string; size?: number }) { const Icon = ({ quill: Feather, wheel: Cog, mortar: FlaskConical, sundial: Sun, compass: Triangle, globe: Globe2, astrolabe: Orbit, law: Scale } as const)[symbol as 'quill'] ?? Landmark; return <Icon size={size} aria-hidden />; }
const extraWonderArt: Record<string, number> = { mausoleum: 0, 'circus-maximus': 1, piraeus: 2, zeus: 3 };
export function Artwork({ index, wonder = false, wonderID }: { index: number; wonder?: boolean; wonderID?: string }) {
 const extraIndex = wonderID ? extraWonderArt[wonderID] : undefined;
 const extraImage = extraIndex !== undefined;
 const source = extraImage ? extra : wonder ? index < 4 ? one : two : buildings;
 const columns = wonder ? 2 : 4;
 const cell = extraImage ? extraIndex : wonder ? index % 4 : index;
 const cellAspect = extraImage ? 1 : wonder ? 4 / 3 : 1;
 if (cell < 0) return <div className="sw-art sw-art-symbol"><Landmark size={32} /></div>;
 return <div className="sw-art" aria-hidden data-sw-artwork={wonderID ?? index}><svg className="sw-art-graphic" viewBox={`${(cell % columns) * cellAspect} ${Math.floor(cell / columns)} ${cellAspect} 1`} preserveAspectRatio="xMidYMid slice"><image href={source} x="0" y="0" width={columns * cellAspect} height="2" preserveAspectRatio="none" /></svg></div>;
}
export function Cost({ cost, coins = 0, chainFree = false }: { cost: number[]; coins?: number; chainFree?: boolean }) {
 const label = chainFree ? '连锁免费' : [coins > 0 && `${coins} 金币`, ...cost.map((n, i) => n > 0 && `${resourceNames[i]} ${n}`)].filter(Boolean).join(' · ') || '免费';
 return <span className="sw-cost" role="img" aria-label={label} title={label} data-sw-cost>{chainFree ? <span><Link2 size={13} aria-hidden />免费</span> : <>{coins > 0 && <span><Coins size={13} aria-hidden />{coins}</span>}{cost.map((n, i) => n > 0 && <span key={i}><ResourceIcon index={i} size={13} />{n}</span>)}{coins === 0 && cost.every(n => !n) && <span>免费</span>}</>}</span>;
}
function CardEffect({ card }: { card: Building }) {
 if (card.science) return <ScienceIcon symbol={card.science} size={14} />;
 if (card.shields) return <><Shield size={14} /><b>{card.shields}</b></>;
 const resource = card.production.findIndex(amount => amount > 0);
 if (resource >= 0) return <><ResourceIcon index={resource} size={14} /><b>{card.production[resource]}</b></>;
 if (card.points) return <><Award size={14} /><b>{card.points}</b></>;
 if (card.gain) return <><Coins size={14} /><b>{card.gain}</b></>;
 if (card.flex?.length) return <Layers3 size={14} />;
 if (card.discount?.length) return <><Coins size={14} /><b>1</b></>;
 if (card.guild) return <Award size={14} />;
 return null;
}
export function BuildingCard({ card, age, back = false, chainFree = false }: { card?: Building; age: number; back?: boolean; chainFree?: boolean }) {
 if (back || !card) return <div className="sw-building sw-card-back"><Landmark size={24} /><b>{['','I','II','III'][age]}</b><small>7 WONDERS DUEL</small></div>;
 return <div className={`sw-building sw-kind-${card.kind}`}><div className="sw-card-top"><Cost cost={card.cost} coins={card.coins} chainFree={chainFree} /><span className="sw-card-effect"><CardEffect card={card} /></span></div><Artwork index={card.art} /><div className="sw-card-caption"><strong>{card.name}</strong>{card.chain && <Link2 size={12} />}<small>{card.english}</small></div></div>;
}
export function WonderCard({ wonder, built = false }: { wonder: Wonder; built?: boolean }) {
 return <div className="sw-wonder"><Artwork index={wonder.art} wonder wonderID={wonder.id} />{built && <small className="sw-wonder-built">已建成</small>}<div><b>{wonder.name}</b><div className="sw-wonder-cost" data-sw-wonder-cost><small>基础建造条件</small><Cost cost={wonder.cost} /></div><div className="sw-wonder-reward"><small>奇迹效果</small><span className="sw-wonder-effect">{wonderEffect(wonder)}</span></div></div></div>;
}
