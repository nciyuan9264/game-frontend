import {useCallback, useEffect, useMemo, useRef, useState, type CSSProperties} from 'react';
import {ArrowUpRight, ArrowRight, Search, Users, Clock3, Bookmark, X, ChevronDown, Dice5, SlidersHorizontal, Check, History, RotateCcw, MessageCircle, Grid2X2} from 'lucide-react';
import {galleryGames as games, galleryCategories as categories, readBookmarks, type GalleryGame as Game} from '../../model/gameGallery';
import type { GameKey } from '../../model/gameCatalog';
import { Link, useNavigate } from 'react-router-dom';
import { ResponsiveDialog } from '@/components/GameUI/ResponsiveDialog';
import { GameTabs } from '@/components/GameUI/GameTabs';
import { getProfile } from '@/features/game-core/api/auth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import {GameGlyph, BrandMark} from './GameGlyph';
import communityQr from '../../assets/wechat-group-qr.jpg';
import styles from './index.module.less';

const gameStyle = (g:Game) => ({'--game-accent':g.accent,'--game-tint':g.tint,'--art-background':g.artBackground || g.tint} as CSSProperties);
function Level({game}:{game:Game}){return <span className="difficulty"><span className="level-bars" aria-hidden="true">{[1,2,3,4].map(i=><i key={i} className={i<=game.level?'lit':''}/>)}</span>{game.difficulty}</span>}
function GameCard({game,onOpen,saved,onSave,index}:{game:Game;onOpen:(g:Game)=>void;saved:boolean;onSave:(id:GameKey)=>void;index:number}){
 return <article className="game-card" style={gameStyle(game)} data-game-id={game.id}>
   <button type="button" className="card-hit" onClick={()=>onOpen(game)} aria-label={`查看${game.name}详情`} />
   <div className="card-art">
     <img src={game.image} alt={`${game.name}专属封面`} loading={index<8?'eager':'lazy'} style={{objectPosition:game.crop || 'center',objectFit:game.artFit || 'cover'}} />
     <span className="art-category">{game.genre}</span>
     <button type="button" className={`save-button ${saved?'saved':''}`} onClick={()=>onSave(game.id)} aria-label={`${saved?'取消收藏':'收藏'}${game.name}`} aria-pressed={saved}><Bookmark size={15} fill={saved?'currentColor':'none'} /></button>
     <span className="card-art-arrow" aria-hidden="true"><ArrowUpRight size={20}/></span>
   </div>
   <div className="card-content">
     <div className="card-name-row"><span className="game-emblem"><GameGlyph id={game.id}/></span><div><p className="english-name">{game.english}</p><h3>{game.name}</h3></div></div>
     <p className="card-tagline">{game.tagline}</p>
     <div className="card-meta"><span><Users size={13}/>{game.players}</span><span><Clock3 size={13}/>{game.duration}</span><Level game={game}/></div>
   </div>
 </article>;
}
function GameDialog({game,onClose,saved,onSave}:{game:Game;onClose:()=>void;saved:boolean;onSave:(id:GameKey)=>void}) {
 const [tab,setTab]=useState<'about'|'rules'>('about');
 return <ResponsiveDialog title={game.name} eyebrow={game.english} onClose={onClose} placement="adaptive" wide className={styles.dialog}
  footer={<div className="gallery-dialog-footer" style={gameStyle(game)}><Link to={game.guideRoute}>完整玩法<ArrowUpRight size={16}/></Link><Link to={game.rankingsRoute}>排行<ArrowUpRight size={16}/></Link><Link className="play-button" to={game.route} aria-label={`进入${game.name}大厅`}>进入游戏大厅<ArrowRight size={18}/></Link></div>}>
  <div className="dialog-content" style={gameStyle(game)}>
   <div className="dialog-art"><img src={game.image} alt={`${game.name}主题封面`} style={{objectPosition:game.crop||'50% 52%',objectFit:game.artFit||'cover'}}/><div className="dialog-art-shade"/>
    <button type="button" className={`dialog-save ${saved?'saved':''}`} onClick={()=>onSave(game.id)} aria-label={`${saved?'取消收藏':'收藏'}${game.name}`} aria-pressed={saved}><Bookmark size={16} fill={saved?'currentColor':'none'}/>{saved?'已收藏':'加入收藏'}</button>
    <span className="dialog-emblem"><GameGlyph id={game.id} size={34}/></span>
   </div>
   <div className="dialog-facts"><div><Users size={18}/><span><small>游戏人数</small><b>{game.players}</b></span></div><div><Clock3 size={18}/><span><small>一局时间</small><b>{game.duration}</b></span></div><div><SlidersHorizontal size={18}/><span><small>上手难度</small><b>{game.difficulty}</b></span></div></div>
   <GameTabs items={[{value:'about',label:'关于这款游戏'},{value:'rules',label:'玩法速览'}]} value={tab} onChange={setTab} ariaLabel="游戏详情内容" className="dialog-tabs" getItemProps={item=>({id:`${game.id}-${item.value}-tab`,'aria-controls':`${game.id}-${item.value}-panel`})}/>
   <div id={`${game.id}-${tab}-panel`} role="tabpanel" aria-labelledby={`${game.id}-${tab}-tab`} className={tab==='about'?'about-panel':'rules-panel'}>
    {tab==='about'?<><h3>{game.tagline}</h3><p>{game.description}</p><div className="game-tags">{game.tags.map(tag=><span key={tag}>{tag}</span>)}</div></>:<><ol>{game.rules.map((rule,index)=><li key={rule}><span>0{index+1}</span><p>{rule}</p></li>)}</ol><Link to={game.guideRoute}>查看完整玩法<ArrowUpRight size={16}/></Link></>}
   </div>
  </div>
 </ResponsiveDialog>;
}
function CommunityDialog({onClose}:{onClose:()=>void}) {
 return <ResponsiveDialog title="下一局，一起玩。" eyebrow="GAMEBUS 玩家社区" onClose={onClose} placement="center" className={styles.dialog}>
  <div className="community-content"><span className="community-icon"><MessageCircle size={24}/></span><p>找搭子、聊桌游，也让 GameBus 更好一点。</p><a href={communityQr} target="_blank" rel="noreferrer" aria-label="查看玩家群二维码原图"><img src={communityQr} alt="桌游线上版微信玩家群二维码"/></a><span>使用微信扫码加入玩家群</span><small>约局、反馈与版本更新</small></div>
 </ResponsiveDialog>;
}
export default function Home(){
 const navigate=useNavigate();
 const loadProfile=useCallback(()=>getProfile({suppressAuthRedirect:true}),[]);
 const {data:profile}=useAsyncResource(loadProfile);
 const isAdmin=profile?.roles.some(role=>role.toLowerCase()==='admin')??false;
 const page=useRef<HTMLDivElement>(null);
 const [category,setCategory]=useState('all'); const [query,setQuery]=useState(''); const [playerFilter,setPlayerFilter]=useState('all'); const [timeFilter,setTimeFilter]=useState('all'); const [sort,setSort]=useState('recommended');
 const [nav,setNav]=useState<'discover'|'favorites'>('discover'); const [favorites,setFavorites]=useState<GameKey[]>(readBookmarks);const [selected,setSelected]=useState<Game|null>(null); const [community,setCommunity]=useState(false);const [toast,setToast]=useState('');
 const search=useRef<HTMLInputElement>(null);
 useEffect(()=>{try{localStorage.setItem('gamebus-bookmarks-v1',JSON.stringify(favorites));}catch{}},[favorites]);
 useEffect(()=>{if(!toast)return;const id=setTimeout(()=>setToast(''),2400);return()=>clearTimeout(id);},[toast]);
 useEffect(()=>{const previousTitle=document.title;document.title='GameBus · 好玩，不止一面';const key=(e:KeyboardEvent)=>{if(!selected&&!community&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();search.current?.focus();}};window.addEventListener('keydown',key);return()=>{document.title=previousTitle;window.removeEventListener('keydown',key);};},[selected,community]);
 const filtered=useMemo(()=>{
  const q=query.trim().toLowerCase();let result=games.filter(g=>{
   const matchNav=nav!=='favorites'||favorites.includes(g.id);
   const matchCat=category==='all'||(category==='easy'?g.level<=2:g.category===category);
   const matchQuery=!q||[g.name,g.english,g.genre,g.tagline,g.description,...g.tags].some(v=>v.toLowerCase().includes(q));
   const p=Number(playerFilter);const matchPlayers=playerFilter==='all'||(g.minPlayers<=p&&g.maxPlayers>=p);
   const matchTime=timeFilter==='all'||(timeFilter==='short'?g.maxTime<=30:timeFilter==='medium'?g.maxTime>30&&g.maxTime<=60:g.maxTime>60);
   return matchNav&&matchCat&&matchQuery&&matchPlayers&&matchTime;
  });
  if(sort==='shortest')result=[...result].sort((a,b)=>a.maxTime-b.maxTime);if(sort==='lightest')result=[...result].sort((a,b)=>a.level-b.level);return result;
 },[category,query,playerFilter,timeFilter,sort,nav,favorites]);
 const toggleSave=(id:GameKey)=>{const exists=favorites.includes(id);setFavorites(prev=>exists?prev.filter(v=>v!==id):[...prev,id]);setToast(exists?'已从收藏中移除':'已收藏，留给下一局。');};
 const reset=()=>{setCategory('all');setQuery('');setPlayerFilter('all');setTimeFilter('all');setSort('recommended');};
 const goNav=(value:'discover'|'favorites')=>{setNav(value);reset();page.current?.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});};
 const filteredActive=query.trim()!==''||category!=='all'||playerFilter!=='all'||timeFilter!=='all';
 const randomGame=()=>{const pool=filtered; if(!pool.length)return;setSelected(pool[Math.floor(Math.random()*pool.length)]);};
 const catan=games.find(g=>g.id==='catan')!;const azul=games.find(g=>g.id==='azul')!;const fugitive=games.find(g=>g.id==='fugitive')!;
 return <div className={`${styles.page} app-shell`} ref={page}>
  <header className="site-header"><div className="header-inner">
   <button type="button" className="brand" onClick={()=>goNav('discover')} aria-label="GameBus 首页"><BrandMark/><span>gamebus<span className="brand-period">.</span></span><span className="brand-label">桌游俱乐部</span></button>
   <nav className="main-nav" aria-label="主导航"><button type="button" aria-label="发现游戏" aria-current={nav==='discover'?'page':undefined} className={nav==='discover'?'active':''} onClick={()=>goNav('discover')}>发现游戏</button><button type="button" aria-label="我的收藏" aria-current={nav==='favorites'?'page':undefined} className={nav==='favorites'?'active':''} onClick={()=>goNav('favorites')}>我的收藏{favorites.length>0&&<span>{favorites.length}</span>}</button></nav>
   <div className="header-actions">{isAdmin&&<button type="button" className="community-button" aria-label="打开对局记录" onClick={()=>navigate('/admin/matches')}><History size={16}/><span>对局记录</span></button>}<button type="button" className="community-button" aria-label="玩家社区" onClick={()=>setCommunity(true)}><MessageCircle size={16}/><span>玩家社区</span><ArrowUpRight size={13}/></button></div>
  </div></header>
  <main className="main-content">
   {nav==='discover'&&<>
    <section className="intro"><div><p className="eyebrow">LESS SCROLLING. MORE PLAYING.</p><h1>好玩，不止一面<span className="heading-dot">。</span></h1><p className="intro-description">{games.length} 款桌游，{games.length} 个值得进入的世界。<span>找一张桌，开始你的下一局。</span></p></div><button type="button" className="random-button" aria-label="帮我选一款" onClick={randomGame}><Dice5 size={18}/><span>帮我选一款</span><ArrowUpRight size={15}/></button></section>
    <section className="featured-grid" aria-label="精选游戏">
     <button type="button" className="hero-card" onClick={()=>setSelected(catan)} style={gameStyle(catan)} aria-label="探索卡坦岛">
      <img className="hero-image" src={catan.hero} alt="六边形地块组成的卡坦岛微缩海岛"/><div className="hero-shade"/>
      <div className="hero-copy"><span className="featured-label"><span/>精选推荐 <i>EDITOR'S PICK</i></span><div className="hero-title"><GameGlyph id="catan" size={30}/><p>CATAN</p></div><h2>卡坦岛</h2><p className="hero-tagline">从第一座村庄，<br/>到你的整座海岛。</p><div className="hero-meta"><span><Users size={14}/>{catan.players}</span><span><Clock3 size={14}/>{catan.duration}</span><span>资源经营</span></div><span className="hero-cta">探索这座岛<ArrowUpRight size={17}/></span></div>
      <span className="hero-corner">01 <span>/ SELECTED</span></span>
     </button>
     <div className="side-features"><button type="button" className="side-feature azul-feature" style={gameStyle(azul)} onClick={()=>setSelected(azul)} aria-label="探索花砖物语"><img src={azul.hero} alt="蓝白花砖与陶瓷拱门"/><div className="side-shade"/><div className="side-copy"><span className="side-eyebrow"><GameGlyph id="azul" size={15}/>色彩与巧思</span><h2>花砖物语</h2><p>把灵感，铺成作品。</p><span className="side-bottom">AZUL<ArrowUpRight size={18}/></span></div></button>
     <button type="button" className="side-feature fugitive-feature" style={gameStyle(fugitive)} onClick={()=>setSelected(fugitive)} aria-label="探索逃亡者"><img src={fugitive.hero} alt="午夜城市中的逃亡与追踪"/><div className="side-shade"/><div className="side-copy"><span className="side-eyebrow"><GameGlyph id="fugitive" size={15}/>双人心理战</span><h2>逃亡者</h2><p>这一夜，你追，还是我逃？</p><span className="side-bottom">FUGITIVE<ArrowUpRight size={18}/></span></div></button></div>
    </section>
    <div className="collection-divider"><span>为每一种好奇心，留一张桌。</span><span><i/>无需下载，即开即玩</span></div>
   </>}
   <section className={`collection ${nav==='favorites'?'favorites-collection':''}`} aria-labelledby="collection-title">
    <div className="collection-heading"><div><div className="section-title"><h2 id="collection-title">{nav==='favorites'?'我的收藏':'发现你的下一局'}</h2><span className="result-count">{nav==='favorites'?favorites.length:games.length}</span></div><p>{nav==='favorites'?'心动过的游戏，都为你留在这里。':'从轻松一局，到棋逢对手。'}</p></div><label className="search-box"><Search size={17}/><input ref={search} value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜索游戏、玩法或关键词" aria-label="搜索游戏"/>{query?<button type="button" onClick={()=>setQuery('')} aria-label="清空搜索"><X size={14}/></button>:<kbd>Ctrl / ⌘ K</kbd>}</label></div>
    <div className="filter-row"><div className="category-list" aria-label="游戏分类">{categories.map(cat=><button type="button" key={cat.id} className={category===cat.id?'selected':''} aria-pressed={category===cat.id} onClick={()=>setCategory(cat.id)}>{cat.id==='all'&&<Grid2X2 size={13}/>} {cat.label}</button>)}</div><div className="secondary-filters"><label className={playerFilter!=='all'?'filter-select active-filter':'filter-select'}><Users size={13}/><select value={playerFilter} onChange={e=>setPlayerFilter(e.target.value)} aria-label="游戏人数"><option value="all">人数不限</option>{Array.from({length:Math.max(...games.map(game=>game.maxPlayers))},(_,index)=>index+1).map(p=><option key={p} value={p}>{p} 人可玩</option>)}</select><ChevronDown size={12}/></label><label className={timeFilter!=='all'?'filter-select active-filter':'filter-select'}><Clock3 size={13}/><select value={timeFilter} onChange={e=>setTimeFilter(e.target.value)} aria-label="游戏时长"><option value="all">时长不限</option><option value="short">30 分钟内</option><option value="medium">30–60 分钟</option><option value="long">60 分钟以上</option></select><ChevronDown size={12}/></label></div></div>
    <div className="results-line" aria-live="polite"><span>{filteredActive?'找到':'共'} <b>{filtered.length}</b> 款游戏{filteredActive&&<button type="button" className="reset-filters" onClick={reset}><RotateCcw size={11}/>重置筛选</button>}</span><label className="sort-select"><select aria-label="游戏排序" value={sort} onChange={e=>setSort(e.target.value)}><option value="recommended">精选排序</option><option value="shortest">时长从短到长</option><option value="lightest">从易到难</option></select><ChevronDown size={11}/></label></div>
    {filtered.length>0?<div className="game-grid" aria-label="选择游戏">{filtered.map((game,index)=><GameCard key={game.id} game={game} index={index} onOpen={setSelected} saved={favorites.includes(game.id)} onSave={toggleSave}/>)}</div>:<div className="empty-state"><span className="empty-icon">{nav==='favorites'&&favorites.length===0?<Bookmark size={29}/>:<Search size={29}/>}</span><h3>{nav==='favorites'&&favorites.length===0?'把喜欢的游戏，留给下一局。':'还没找到这张桌。'}</h3><p>{nav==='favorites'&&favorites.length===0?'点一下游戏封面上的收藏图标，它就会出现在这里。':'试试其他关键词，或放宽人数与时长条件。'}</p><button type="button" onClick={()=>{if(nav==='favorites'&&favorites.length===0)goNav('discover');else reset();}}>{nav==='favorites'&&favorites.length===0?'去发现游戏':'清除筛选'}<ArrowRight size={15}/></button></div>}
    </section>
   <footer className="site-footer"><div><span className="footer-brand"><BrandMark/>gamebus.</span><p>小小一张桌，大大的世界。</p></div><div><span>为一起玩的时光而造。</span><button type="button" onClick={()=>setCommunity(true)}>玩家社区<ArrowUpRight size={13}/></button></div></footer>
  </main>
  {selected&&<GameDialog key={selected.id} game={selected} onClose={()=>setSelected(null)} saved={favorites.includes(selected.id)} onSave={toggleSave}/>}
  {community&&<CommunityDialog onClose={()=>setCommunity(false)}/>}
  {toast&&<div className="toast" role="status"><Check size={16}/>{toast}</div>}
 </div>;
}
