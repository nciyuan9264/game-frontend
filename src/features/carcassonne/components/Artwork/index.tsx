import { useId, type SVGProps } from 'react';
import type { Tile, Feature } from '../../model/types';
import { TILES } from '../../model/catalog';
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
export function featurePosition(tile: Tile, f: Feature): { x: number; y: number } {
  const t = TILES[tile.type]; const artType = aliases[tile.type]; let x = 50, y = 50;
  const i = Number(f.id.split(':')[1]);
  if (f.kind === 'monastery') { x = 51; y = 46; }
  if (f.kind === 'city') {
    if (t.cities[i]?.length === 1) { const side = t.cities[i][0]; [x,y] = [[50,16],[84,50],[50,84],[16,50]][side]; }
    else if (t.cities[i]?.length === 2 && t.id !== 'band') { x = 74; y = 25; }
    else { x = 65; y = 43; }
  }
  if (f.kind === 'road') {
    if (artType === 'start') { x = 55; y = 53; }
    else if (artType === 'curve') { x = 67; y = 34; }
    else if (t.roads[i]?.length === 1) { [x,y] = [[50,24],[76,50],[50,77],[24,50]][t.roads[i][0]]; }
    else if (artType === 'cornerroad') { x = 35; y = 72; }
    else { x = 50; y = 56; }
  }
  if (f.kind === 'field') {
    if (tile.type === 'J') { x = i ? 82 : 26; y = i ? 80 : 65; }
    else if (tile.type === 'K') { x = i ? 18 : 77; y = i ? 80 : 65; }
    else if (artType === 'cap') { x = 52; y = 72; }
    else if (artType === 'start') { x = 45; y = i === 0 ? 34 : 79; }
    else if (artType.includes('triple')) { x = 12; y = i ? 29 : 69; }
    else if (artType.includes('corner')) { x = i ? 18 : 38; y = i ? 85 : 62; }
    else if (artType === 'straight') { x = i ? 77 : 23; y = 58; }
    else if (artType === 'curve') { x = i ? 29 : 80; y = i ? 74 : 17; }
    else if (artType === 'band') { x = i ? 12 : 88; y = 50; }
    else { x = 21 + i * 27; y = 78; }
  }
  for (let r = 0; r < tile.rot; r++) [x,y] = [100-y,x]; return { x,y };
}
export function TileArt({ type = 'E', rot = 0, className = '', muted = false, ...props }: { type?: string; rot?: number; muted?: boolean } & SVGProps<SVGSVGElement>) {
  const uid = useId().replace(/:/g,''); const t = TILES[type] || TILES.E; const artType = aliases[type];
  let shapes: { path: string; wall: string }[] = [];
  t.cities.forEach(s => {
    if (s.length === 1) {
      const side = s[0]; const paths = [
        { path:'M0 0H100L92 18Q50 43 8 18Z',wall:'M7 19Q50 44 93 19' },
        { path:'M100 0V100L82 92Q57 50 82 8Z',wall:'M81 7Q56 50 81 93' },
        { path:'M0 100H100L92 82Q50 57 8 82Z',wall:'M7 81Q50 56 93 81' },
        { path:'M0 0V100L18 92Q43 50 18 8Z',wall:'M19 7Q44 50 19 93' },
      ]; shapes.push(paths[side]);
    } else if (s.length === 2 && artType !== 'band') shapes.push({ path:'M0 0H100V100L78 89Q69 35 10 24Z',wall:'M9 24Q67 34 78 91' });
    else if (s.length === 2) shapes.push({ path:'M0 0H100L73 34V66L100 100H0L27 66V34Z',wall:'M1 1L27 34V66L1 99M99 1L73 34V66L99 99' });
    else if (s.length === 3) shapes.push({ path:'M0 0H100V100H0Q52 50 0 0Z',wall:'M1 1Q52 50 1 99' });
    else shapes.push({ path:'M0 0H100V100H0Z',wall:'M6 6H94V94H6Z' });
  });
  const paths: string[] = [];
  t.roads.forEach(ports => {
    const p = [[50,0],[100,50],[50,100],[0,50]];
    if (ports.length === 2) paths.push(`M${p[ports[0]].join(' ')}Q50 50 ${p[ports[1]].join(' ')}`);
    else paths.push(`M${p[ports[0]].join(' ')}L50 50`);
  });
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
        {shapes.map((s,i) => <g key={i}><path d={s.path} fill="#d4b789"/><path d={s.wall} fill="none" stroke="#9b885f" strokeWidth="5" opacity=".2" transform="translate(1 2)"/><path d={s.wall} fill="none" stroke="#f2dfb2" strokeWidth="4.3"/><path d={s.wall} fill="none" stroke="#947b51" strokeWidth=".65" strokeDasharray="2 4"/></g>)}
        {t.cities.map((s,i) => s.length === 1 ? <g key={i} transform={`rotate(${s[0]*90} 50 50)`}><House x={22} y={5} w={15} h={11}/><House x={45} y={11} w={13} h={10}/><House x={68} y={4} w={15} h={12}/></g> : <g key={i}>
          <House x={58} y={13} w={17} h={14}/><House x={79} y={36} w={14} h={18} angle={90}/>
          {s.length > 2 && <><House x={54} y={68} w={18} h={13}/><House x={77} y={77} w={13} h={11}/><circle cx="63" cy="49" r="5" fill="#eddbab" stroke="#967f56" strokeWidth="1"/><circle cx="63" cy="49" r="2.7" fill="#839b98"/></>}
        </g>)}
        {paths.map((p,i) => <g key={i}><path d={p} fill="none" stroke="#ae9b6d" strokeWidth="12"/><path d={p} fill="none" stroke="#f0dfb1" strokeWidth="9"/><path d={p} fill="none" stroke="#ceb989" strokeWidth=".7" strokeDasharray="2 4"/></g>)}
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
  const t = TILES[tile.type], i = Number(feature.id.split(':')[1]); const artType = aliases[tile.type]; let path = '';
  if (feature.kind === 'field') {
    if (artType === 'cap') path = 'M0 20Q50 45 100 20V100H0Z';
    else if (artType === 'start') path = i ? 'M0 57Q50 64 100 56V100H0Z' : 'M0 20Q50 45 100 20V46Q50 52 0 47Z';
    else if (artType === 'straight') path = i ? 'M57 0H100V100H57Q62 75 56 50Q50 25 57 0Z' : 'M0 0H43Q38 25 44 50Q49 75 44 100H0Z';
    else if (artType === 'curve') path = i ? 'M0 0H44Q41 40 100 56V100H0Z' : 'M56 0H100V44Q62 40 56 0Z';
    else if (artType.startsWith('triple')) path = artType === 'tripleroad' ? (i ? 'M0 0Q31 28 24 44H0Z' : 'M0 56H24Q31 72 0 100Z') : 'M0 0Q52 50 0 100Z';
    else if (artType === 'cornerroad') path = i ? 'M0 56Q40 60 44 100H0Z' : 'M0 25Q65 35 77 100H55Q51 55 0 45Z';
    else if (artType.includes('corner')) path = 'M0 25Q70 35 77 100H0Z';
    else if (artType === 'band') path = i ? 'M0 0L27 34V66L0 100Z' : 'M100 0L73 34V66L100 100Z';
    else if (artType === 'double') path = 'M0 20Q50 45 100 20V80Q50 55 0 80Z';
    else if (tile.type === 'J') path = i ? 'M100 57Q57 57 57 100H100Z' : 'M0 28Q50 45 100 28V43Q43 43 43 100H0Z';
    else if (tile.type === 'K') path = i ? 'M0 57Q43 57 43 100H0Z' : 'M0 28Q50 45 100 28V100H57Q57 43 0 43Z';
    else if (artType === 'caproad') path = i ? 'M0 20Q25 34 44 33V100H0Z' : 'M56 33Q75 34 100 20V100H56Z';
    else if (t.monastery) path = 'M0 0H100V100H0ZM34 28V72H72V28Z';
    else { const ports = t.fields[i] || []; const points = [[25,0],[75,0],[100,25],[100,75],[75,100],[25,100],[0,75],[0,25]]; path = `M50 50${ports.map(p => `L${points[p][0]} ${points[p][1]}`).join('')}Z`; }
  } else if (feature.kind === 'city') {
    const s = t.cities[i];
    if (s.length === 1) return <svg className="feature-tint" viewBox="0 0 100 100" aria-hidden {...props}><g transform={`rotate(${(tile.rot+s[0])*90} 50 50)`}><path d="M0 0H100L92 18Q50 43 8 18Z" fill={color} fillOpacity=".3" stroke={color} strokeWidth="2"/></g></svg>;
    if (s.length === 4) path = 'M1 1H99V99H1Z';
    else if (s.length === 3) path = 'M0 0H100V100H0Q52 50 0 0Z';
    else if (artType === 'band') path = 'M0 0H100L73 34V66L100 100H0L27 66V34Z';
    else path = 'M0 0H100V100L78 89Q69 35 10 24Z';
  } else if (feature.kind === 'road') {
    const pts = t.roads[i].map(p => [[50,0],[100,50],[50,100],[0,50]][p]);
    path = pts.length === 2 ? `M${pts[0][0]} ${pts[0][1]}Q50 50 ${pts[1][0]} ${pts[1][1]}` : `M${pts[0][0]} ${pts[0][1]}L50 50`;
    return <svg className="feature-tint" viewBox="0 0 100 100" aria-hidden {...props}><g transform={`rotate(${tile.rot*90} 50 50)`}><path d={path} fill="none" stroke={color} strokeOpacity=".45" strokeWidth="11"/></g></svg>;
  } else path = 'M33 29H72V73H33Z';
  return <svg className="feature-tint" viewBox="0 0 100 100" aria-hidden {...props}><g transform={`rotate(${tile.rot*90} 50 50)`}><path d={path} fillRule="evenodd" fill={color} fillOpacity=".3" stroke={color} strokeWidth="1.8"/></g></svg>;
}
