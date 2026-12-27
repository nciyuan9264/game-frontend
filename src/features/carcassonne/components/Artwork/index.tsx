import { useId, type SVGProps } from 'react';
import type { Tile, Feature } from '../../model/types';
import { TILES } from '../../model/catalog';
import { meeplePlacement, ROAD_WIDTH, tileGeometry } from '../../model/geometry';
import hero from '../../assets/hero.webp';
import explorer from '../../assets/explorer.webp';
export { hero, explorer };
const aliases: Record<string, string> = { A: 'monasteryroad', B: 'monastery', C: 'full', D: 'start', E: 'cap', F: 'band', G: 'band', H: 'double', I: 'doublecorner', J: 'caproad', K: 'caproad', L: 'junction', M: 'corner', N: 'corner', O: 'cornerroad', P: 'cornerroad', Q: 'tripleshield', R: 'triple', S: 'tripleroad', T: 'tripleroad', U: 'straight', V: 'curve', W: 'junction', X: 'cross' };


export function Meeple({ color = '#b75c3d', size = 30, number, lying = false, className = '', ...props }: { color?: string; size?: number; number?: number; lying?: boolean } & SVGProps<SVGSVGElement>) {
  return <svg aria-hidden="true" className={`meeple ${className}`} width={size} height={size * 1.1} viewBox="0 0 44 49" {...props} style={{ ...props.style, transform: lying ? 'rotate(90deg)' : props.style?.transform }}>
    <path d="M22 2C16 2 12 6 12 12c0 3 1 5 3 7L3 25c-4 2-3 7 1 8l9-3-4 13c-1 4 2 5 5 5l8-10 8 10c3 0 6-1 5-5l-4-13 9 3c4-1 5-6 1-8l-12-6c2-2 3-4 3-7 0-6-4-10-10-10Z" fill={color} stroke="rgba(255,255,255,.75)" strokeWidth="1.4"/>
    <path d="M18 6c-4 1-5 5-4 8M7 28l9-3M15 43l7-9" fill="none" stroke="white" strokeOpacity=".2" strokeWidth="2" strokeLinecap="round"/>
    {number !== undefined && <text x="22" y="32" fill="#fff9eb" fontSize="14" textAnchor="middle" fontWeight="700">{number}</text>}
  </svg>;
}
function House({ x, y, w = 16, h = 12, angle = 0 }: { x: number; y: number; w?: number; h?: number; angle?: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${angle} ${w/2} ${h/2})`}>
    <rect x="1.5" y="2.5" width={w} height={h} rx="1" fill="#ac9b72" opacity=".35"/>
    <rect width={w} height={h} rx="1" fill="#ecddae" stroke="#9c6d49" strokeWidth=".7"/>
    <path d={`M-1 0L${w/2} -3L${w+1} 0V${h-2}L${w/2} ${h+1}L-1 ${h-2}Z`} fill="#bd7655" stroke="#965d43" strokeWidth=".5"/>
    <path d={`M${w/2} -2V${h}M1 2H${w-1}M1 5H${w-1}M1 8H${w-1}`} stroke="#e0a381" strokeWidth=".6"/>
  </g>;
}
function Trees({ x, y, small = false }: { x: number; y: number; small?: boolean }) {
  return <g transform={`translate(${x} ${y}) scale(${small ? .65 : 1})`}>
    <ellipse cx="1" cy="6" rx="7" ry="3" fill="#587054" opacity=".12"/>
    <path d="M0 6V-5M7 7V-1" stroke="#796746" strokeWidth="1.3"/>
    <path d="M0-14C-6-9-6 4 0 4c6 0 6-13 0-18ZM7-8c-4 3-4 12 0 12s4-9 0-12Z" fill="#68805a" stroke="#526b4e" strokeWidth=".7"/>
    <path d="M0-12V1M7-6V1" stroke="#b2c399" strokeOpacity=".6" strokeWidth=".6"/>
  </g>;
}
export function featurePosition(tile: Tile, feature: Feature): { x: number; y: number } {
  const { x, y } = meeplePlacement(tile, feature); return { x, y };
}
export function TileArt({ type = 'E', rot = 0, className = '', muted = false, ...props }: { type?: string; rot?: number; muted?: boolean } & SVGProps<SVGSVGElement>) {
  const uid = useId().replace(/:/g,''); const t = TILES[type] || TILES.E; const artType = aliases[type];
  const geometry = tileGeometry(t.id); const shapes = geometry.cities;
  const paths = geometry.roads.map(road => road.path);
  return <svg viewBox="0 0 100 100" className={`tile-art ${className}`} aria-hidden="true" {...props} style={{ ...props.style, opacity:muted ? .5 : 1 }}>
    <defs>
      <linearGradient id={`grass${uid}`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#d1dcba"/><stop offset="1" stopColor="#b7c69b"/></linearGradient>
      <clipPath id={`clip${uid}`}><rect width="100" height="100" rx="3"/></clipPath>
    </defs>
    <g clipPath={`url(#clip${uid})`}>
      <rect width="100" height="100" fill={`url(#grass${uid})`}/>
      <path d="M-8 75Q30 39 111 79M-8 81Q30 45 111 85M-8 87Q30 51 111 91" fill="none" stroke="#e5eccf" strokeWidth=".8" opacity=".4"/>
      <g transform={`rotate(${rot*90} 50 50)`}>
        <Trees x={20} y={75} small/><Trees x={79} y={77} small/>
        <path d="M33 79l2-4 1 4M85 35l2-5 2 5M29 42l2-4 1 4" stroke="#859966" strokeWidth="1" fill="none" opacity=".65"/>
        {shapes.map((s,i) => <g key={i} transform={`rotate(${(s.rotation ?? 0)*90} 50 50)`}><path d={s.path} fill="#d4b789"/><path d={s.wall} fill="none" stroke="#9b885f" strokeWidth="5" opacity=".2" transform="translate(1 2)"/><path d={s.wall} fill="none" stroke="#f2dfb2" strokeWidth="4.3"/><path d={s.wall} fill="none" stroke="#947b51" strokeWidth=".65" strokeDasharray="2 4"/></g>)}
        {t.cities.map((s,i) => s.length === 1 ? <g key={i} transform={`rotate(${s[0]*90} 50 50)`}><House x={22} y={5} w={15} h={11}/><House x={45} y={11} w={13} h={10}/><House x={68} y={4} w={15} h={12}/></g> : <g key={i}>
          <House x={58} y={13} w={17} h={14}/><House x={79} y={36} w={14} h={18} angle={90}/>
          {s.length > 2 && <><House x={54} y={68} w={18} h={13}/><House x={77} y={77} w={13} h={11}/><circle cx="63" cy="49" r="5" fill="#eddbab" stroke="#967f56" strokeWidth="1"/><circle cx="63" cy="49" r="2.7" fill="#839b98"/></>}
        </g>)}
        {paths.map((p,i) => <g key={i}><path d={p} fill="none" stroke="#ae9b6d" strokeWidth={ROAD_WIDTH}/><path d={p} fill="none" stroke="#f0dfb1" strokeWidth="9"/><path d={p} fill="none" stroke="#ceb989" strokeWidth=".7" strokeDasharray="2 4"/></g>)}
        {(artType === 'junction' || artType === 'cross') && <g><circle cx="50" cy="50" r="10" fill="#d9c496"/><House x={43} y={43} w={12} h={10}/></g>}
        {t.monastery && <g><rect x="33" y="32" width="37" height="39" rx="5" fill="#9d956f" opacity=".2"/><rect x="37" y="35" width="27" height="30" rx="2" fill="#f6e5be" stroke="#9c8560" strokeWidth="1"/><path d="M33 35L51 25L69 35V50H33Z" fill="#b77a58" stroke="#915b41" strokeWidth="1"/><path d="M51 26V49M35 38H67M35 42H67M35 46H67" stroke="#dfab83" strokeWidth=".9"/><rect x="48" y="53" width="8" height="12" rx="4" fill="#8d7957"/><rect x="58" y="26" width="10" height="17" fill="#eee0b9" stroke="#9c8560" strokeWidth=".8"/><path d="M56 26L63 18L70 26Z" fill="#b87350"/><rect x="61" y="29" width="4" height="7" rx="2" fill="#81785a"/></g>}
        {!!t.shield.length && <g transform="translate(65 55)"><path d="M-6-7H6V0Q5 6 0 9Q-5 6-6 0Z" fill="#f8e9c2" stroke="#a18a58" strokeWidth="1"/><path d="M0-6H5V0Q4 4 0 7Z" fill="#7696a1"/></g>}
      </g>
      <rect x=".8" y=".8" width="98.4" height="98.4" rx="3" fill="none" stroke="#f6f1d7" strokeWidth="1.6" opacity=".75"/>
    </g>
  </svg>;
}
export function TileStack({ farms = false }: { farms?: boolean }) {
  return <div className="tile-stack"><div className="stack-one"><TileArt type={farms ? 'V' : 'N'} rot={3}/></div><div className="stack-two"><TileArt type={farms ? 'B' : 'Q'}/></div><div className="stack-three"><TileArt type={farms ? 'U' : 'D'} rot={farms ? 1 : 0}/></div>{farms && <span className="stack-meeple"><Meeple color="#b75c3d" size={36} lying/></span>}</div>;
}

export function FeatureTint({ tile, feature, color = '#3e7359', ...props }: { tile:Tile; feature:Feature; color?:string } & SVGProps<SVGSVGElement>) {
  const uid = useId().replace(/:/g, ''); const geometry = tileGeometry(tile.type);
  const i = Number(feature.id.split(':')[1]), field = geometry.fields[i];
  const rotation = (turns = 0) => `rotate(${turns * 90} 50 50)`;
  return <svg className="feature-tint" viewBox="0 0 100 100" aria-hidden="true" {...props}
    data-carcassonne-feature={feature.id} data-feature-tile={tile.type} data-feature-rotation={tile.rot}>
    <g transform={rotation(tile.rot)}>
      {feature.kind === 'field' && field && <>
        <defs><mask id={`field${uid}`} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100" style={{ maskType: 'luminance' }}>
          <path d={field.zone.path} fill="white" />
          {field.holes.map((shape, index) => <path key={`hole${index}`} d={shape.path} fill="black" />)}
          {geometry.cities.map((shape, index) => <g key={`city${index}`} transform={rotation(shape.rotation)}><path d={shape.path} fill="black" /><path d={shape.wall} fill="none" stroke="black" strokeWidth="4.3" /></g>)}
          {geometry.roads.map((shape, index) => <path key={`road${index}`} d={shape.path} fill="none" stroke="black" strokeWidth={ROAD_WIDTH} />)}
          {geometry.obstacles.map((shape, index) => <path key={`obstacle${index}`} d={shape.path} fill="black" />)}
        </mask></defs>
        <rect width="100" height="100" fill={color} fillOpacity=".3" mask={`url(#field${uid})`} />
      </>}
      {feature.kind === 'city' && geometry.cities[i] && <path d={geometry.cities[i].path} transform={rotation(geometry.cities[i].rotation)} fill={color} fillOpacity=".3" stroke={color} strokeWidth="1.8" />}
      {feature.kind === 'road' && geometry.roads[i] && <path d={geometry.roads[i].path} fill="none" stroke={color} strokeOpacity=".45" strokeWidth={ROAD_WIDTH} />}
      {feature.kind === 'monastery' && <path d={geometry.obstacles[0]?.path} fill={color} fillOpacity=".3" stroke={color} strokeWidth="1.8" />}
    </g>
  </svg>;
}
