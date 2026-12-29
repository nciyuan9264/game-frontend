import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, Check, CircleHelp, Coins, EyeOff, Gavel, History, Home, LockKeyhole, Minus, Plus, ReceiptText, ShieldCheck } from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameMatchViewport } from '@/components/GameUI/GameMatchViewport';
import { GameMatchTopbar } from '@/components/GameUI/GameMatchTopbar';
import { GameMobileTopbarCountdown } from '@/components/GameUI/GameMobileTopbar';
import { GameBoardActionLayout, GameActionPanel } from '@/components/GameUI/GameBoardActionLayout';
import { GameScrollRegion } from '@/components/GameUI/GameScrollRegion';
import { ResponsiveDialog } from '@/components/GameUI/ResponsiveDialog';
import { useGameViewport } from '@/components/GameUI/GameViewport';
import { Cheque, PlayerAvatar } from '../components/GamePieces';
import { useForSaleInteraction } from '../hooks/useForSaleInteraction';
import type { ForSaleSession } from '../hooks/useForSaleSession';
import { playerLabel, playerName, type GameSnapshot } from '../model/session';
import { chequeMoney, refund } from '../model/types';
import { Results } from './Results';
import { PlayArtwork } from './PlayArtwork';
import { playProperty } from './play-properties';
import { PlayParticles, useForSalePlayMotion } from './play-motion';
import styles from './play.module.css';

type Panel = 'pass' | 'assets' | 'rules' | 'log';
function useCountdown(deadline?: string) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => { if (!deadline) return; const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, [deadline]);
  return deadline ? `${Math.max(0, Math.ceil((Date.parse(deadline) - now) / 1000))}s` : '';
}
export const Play = ({ session, data, onLeave, onStartNextMatch, startNextMatchPending }: {
  session: ForSaleSession; data: GameSnapshot; onLeave: () => void; onStartNextMatch: () => void; startNextMatchPending: boolean;
}) => {
  const viewport = useGameViewport(), mobile = viewport.width < 768;
  const detailBudget = mobile && viewport.height > 640 && viewport.height <= 760 ? 124 : 148;
  const root = useRef<HTMLElement>(null);
  const galleryRef = useRef<HTMLDivElement>(null), latestData = useRef(data); latestData.current = data;
  const passContext = useRef<string>();
  const interaction = useForSaleInteraction(session, data);
  const { events, reduced } = useForSalePlayMotion(data, session.connection.status === 'connected', session.connection.epoch?.current ?? 0);
  const [panel, setPanel] = useState<Panel>(), [reviewing, setReviewing] = useState(false), [focused, setFocused] = useState<number>();
  const panelGeneration = useRef(0), awaitingPass = useRef<{ generation: number; matchID: string; round: number }>();
  const d = data.roomData, self = data.playerData[data.playerId], phase = d.gameStatus;
  const auction = phase === 'auction', buying = auction || phase === 'buyResult';
  const selling = phase.startsWith('sell') || phase === 'end';
  const myTurn = auction && d.currentPlayer === data.playerId && !self?.passed;
  const enabled = interaction.enabled, canPass = enabled && myTurn;
  const purchase = d.purchases.at(-1), sale = d.sales.at(-1);
  const currentPurchase = purchase?.round === d.round ? purchase : undefined;
  const currentSale = sale?.round === d.round || phase === 'end' ? sale : undefined;
  const mySale = currentSale?.trades.find(t => t.playerID === data.playerId);
  const countdown = useCountdown(auction ? d.turnDeadline : phase === 'sellSelect' && !self?.locked ? self?.actionDeadline : d.transitionDeadline);
  const maxBid = (self?.coins ?? 0) + (self?.bid ?? 0), minimum = d.highestBid + 1;
  const delta = Math.max(0, interaction.bid - (self?.bid ?? 0));
  const validBid = Number.isInteger(interaction.bid) && interaction.bid >= minimum && interaction.bid <= maxBid;
  const owners = new Map<number, string>();
  if (buying) for (const id of d.playerOrder) { const value = data.playerData[id]?.wonProperty; if (value) owners.set(value, id); }
  const roundProperties = [...new Set([...d.propertyMarket, ...owners.keys(), ...(currentPurchase?.trades.map(t => t.property) ?? [])])].sort((a, b) => a - b);
  const gallery = buying ? roundProperties : phase === 'sellReveal' || phase === 'end' ? currentSale?.trades.map(t => t.property).sort((a, b) => a - b) ?? [] : self?.properties ?? [];
  const choice = phase === 'sellSelect' ? self?.locked ? self.lockedProperty : interaction.property : phase === 'sellLocked' ? self?.lockedProperty : mySale?.property;
  const figure = phase === 'sellSelect' || phase === 'sellLocked' ? choice : gallery.includes(focused ?? 0) ? focused : selling ? mySale?.property ?? gallery.at(-1) : self?.wonProperty && gallery.includes(self.wonProperty) ? self.wonProperty : gallery.at(-1);
  const figureOwner = figure ? owners.get(figure) : undefined;
  const group = buying ? 'buy' : phase === 'bridge' ? 'bridge' : 'sell';
  useEffect(() => { setFocused(undefined); }, [data.matchID, d.round, group]);
  useLayoutEffect(() => { if (buying && self?.wonProperty) setFocused(self.wonProperty); }, [buying, self?.wonProperty, data.matchID, d.round]);
  useLayoutEffect(() => {
    const owner = galleryRef.current, target = owner?.querySelector(`[data-fs-property="${figure}"]`);
    if (!owner || !target || !owner.clientWidth) return;
    const a = owner.getBoundingClientRect(), b = target.getBoundingClientRect();
    owner.scrollTo({ left: owner.scrollLeft + b.x - a.x - (a.width - b.width) / 2, behavior: 'auto' });
  }, [figure, mobile, viewport.width]);
  useEffect(() => {
    const current = latestData.current;
    if (current.roomData.gameStatus !== 'auction' || current.playerData[current.playerId]?.passed || passContext.current !== `${current.matchID}:${current.roomData.round}`) setPanel(value => value === 'pass' ? undefined : value);
  }, [data]);
  useEffect(() => {
    const pending = awaitingPass.current;
    if (!pending || data.matchID !== pending.matchID) return;
    if (self?.passed || d.round !== pending.round || phase !== 'auction') {
      if (panelGeneration.current === pending.generation) setPanel(value => value === 'pass' ? undefined : value);
      awaitingPass.current = undefined;
    }
  }, [data.matchID, d.round, phase, self?.passed]);
  const open = (value: Panel) => { panelGeneration.current++; if (value === 'pass') passContext.current = `${data.matchID}:${d.round}`; setPanel(value); };
  const close = () => { panelGeneration.current++; setPanel(undefined); };
  const confirmPass = () => { if (canPass && session.submit('game_pass')) awaitingPass.current = { generation: panelGeneration.current, matchID: data.matchID, round: d.round }; };
  const revealKey = events.find(e => e.kind === 'reveal')?.key;
  const [visibleReveal, setVisibleReveal] = useState<string>();
  useEffect(() => { if (!revealKey || reduced) { setVisibleReveal(revealKey); return; } const timer = setTimeout(() => setVisibleReveal(revealKey), 420); return () => clearTimeout(timer); }, [revealKey, reduced]);
  const sealed = phase === 'sellReveal' && !!revealKey && visibleReveal !== revealKey && !reduced;
  const orderIndex = d.playerOrder.indexOf(data.playerId);
  const order = mobile && orderIndex > 0 ? [...d.playerOrder.slice(orderIndex), ...d.playerOrder.slice(0, orderIndex)] : d.playerOrder;
  const pendingSellers = d.playerOrder.filter(id => !data.playerData[id]?.locked).length;
  const trade = figure ? currentSale?.trades.find(t => t.property === figure) : undefined;
  const wallet = <span className={styles.wallet} data-fs-wallet data-fs-protected aria-label={`可用金币 ${self?.coins ?? '未知'} 枚`}><Coins size={15} /><b>{self?.coins ?? '—'}</b></span>;
  const title = auction ? myTurn ? '轮到你出价' : self?.passed ? '房产已入库，等待本轮结束' : `等待 ${playerLabel(d.currentPlayer, d.players)} 出价`
    : phase === 'buyResult' ? '本轮房产各有所属' : phase === 'bridge' ? '买房完成，准备卖个好价钱'
    : phase === 'sellSelect' ? self?.locked ? '你的暗牌已锁定' : '选一处房产，准备出售'
    : phase === 'sellLocked' || sealed ? '暗牌已齐，准备揭晓' : phase === 'sellReveal' ? '本轮支票已入账' : phase === 'end' ? '终局牌桌' : '正在同步牌桌';
  if (phase === 'end' && !reviewing) return <Results data={data} enabled={enabled} onReview={() => setReviewing(true)} onExit={onLeave}
    onRematch={data.ownerID === data.playerId ? onStartNextMatch : undefined} rematchPending={startNextMatchPending} />;

  const primaryContent: ReactNode = auction ? <div className={styles.primaryRow} data-fs-protected><ActionButton disabled={!canPass} onClick={() => open('pass')}>退出本轮</ActionButton>
    <ActionButton variant="primary" pending={!!session.pending && session.pending.type === 'game_bid'} disabled={!myTurn || !interaction.canBid} onClick={interaction.submitBid}><Gavel size={16} />{myTurn ? `出价 ${Number.isFinite(interaction.bid) ? interaction.bid : '—'} 枚` : self?.passed ? '本轮已退出' : '等待对手'}</ActionButton></div>
    : phase === 'sellSelect' && !self?.locked ? <ActionButton variant="primary" data-fs-protected pending={!!session.pending && session.pending.type === 'game_lock_sale'} disabled={!interaction.canLock} onClick={interaction.lockSale}><LockKeyhole size={16} />锁定这张房产</ActionButton>
    : phase === 'bridge' ? <ActionButton variant="primary" disabled={!enabled} onClick={() => session.submit('game_start_selling')}>开始出售房产<ArrowRight size={16} /></ActionButton>
    : phase === 'end' ? <ActionButton onClick={() => setReviewing(false)}>返回结算</ActionButton>
    : <div className={styles.waitAction} role="status">{phase === 'buyResult' ? '自动进入下一轮' : phase === 'sellReveal' ? '自动继续出售' : phase === 'sellSelect' ? `等待 ${pendingSellers} 位玩家锁定` : '等待权威牌局推进'}<ArrowRight size={16} /></div>;
  const primary = <div className={styles.primary}>{primaryContent}</div>;
  const detail: ReactNode = auction ? <div className={styles.bidDetails}><div className={styles.bidMeta}><span>{mobile && myTurn ? '轮到你 · ' : ''}当前最高 <b>{d.highestBid}</b> 枚</span><span>你已暂押 <b>{self?.bid ?? 0}</b> 枚</span></div>
    <div className={styles.stepper}><span>总出价</span><button type="button" aria-label="减少出价" disabled={!enabled || !myTurn || interaction.bid <= minimum} onClick={() => interaction.setBid(Math.max(minimum, (Number.isFinite(interaction.bid) ? interaction.bid : minimum) - 1))}><Minus size={16} /></button>
      <output aria-label="总出价金币">{Number.isFinite(interaction.bid) ? interaction.bid : '—'}</output>
      <button type="button" aria-label="增加出价" disabled={!enabled || !myTurn || interaction.bid >= maxBid} onClick={() => interaction.setBid(Math.min(maxBid, (Number.isFinite(interaction.bid) ? interaction.bid : minimum) + 1))}><Plus size={16} /></button></div>
    <p className={styles.cost} data-fs-protected>{myTurn ? validBid ? `本次补 ${delta} 枚 · 出价后余 ${(self?.coins ?? 0) - delta} 枚` : minimum > maxBid ? '余额不足以加价，可以退出拿房' : `总出价需为 ${minimum}–${maxBid} 枚的整数` : self?.passed ? `你已获得 ${self.wonProperty} 号房产` : '对手正在行动，出价参与本轮全部房产'}</p>
  </div> : phase === 'buyResult' ? <div className={styles.summary}><Check /><h3>你获得 {self?.wonProperty ?? '—'} 号房产</h3><p>实付 {self?.roundCost ?? 0} 枚 · 已加入你的房产</p><small>{countdown ? `${countdown} 后` : '即将'}自动{d.round < d.totalRounds ? '开始下一轮拍卖' : '进入出售阶段'}</small></div>
    : phase === 'bridge' ? <div className={styles.summary}><ReceiptText /><h3>你持有 {self?.propertyCount ?? 0} 处房产</h3><p>每轮暗选一处，房产等级越高，拿到的支票越高。余币保留计分。</p><small>{countdown && `${countdown} 后自动进入出售`}</small></div>
    : phase === 'sellSelect' ? <div className={styles.summary}>{self?.locked ? <ShieldCheck /> : <EyeOff />}<h3>{self?.locked ? `你已锁定 ${self.lockedProperty} 号房产` : interaction.property ? `已选 ${interaction.property} 号 · ${playProperty(interaction.property).name}` : '先选一张房产，再锁定'}</h3><p>{self?.locked ? `还有 ${pendingSellers} 位玩家未确认，全部确认后自动揭晓。` : '手牌仅自己可见，锁定前可以更换；锁定后不能修改。'}</p>
      <div className={styles.publicCheques} aria-label="本轮公开支票">{d.chequeMarket.map((value, i) => <span key={`${value}:${i}`}>{chequeMoney(value)}</span>)}</div></div>
    : (phase === 'sellReveal' || phase === 'end') && !sealed ? <div className={styles.saleResults} aria-label="本轮出售结果">{currentSale?.trades.slice().sort((a, b) => Number(b.playerID === data.playerId) - Number(a.playerID === data.playerId) || b.property - a.property).map(t => <div key={t.playerID} className={t.playerID === data.playerId ? styles.ownTrade : ''}><PlayerAvatar name={playerName(t.playerID, d.players)} avatar={d.players[t.playerID]?.avatar} ai={d.players[t.playerID]?.ai} size={22} /><span>{playerLabel(t.playerID, d.players)}<small>{t.property} 号房产</small></span><b>{chequeMoney(t.amount)}</b></div>)}</div>
    : <div className={styles.summary}><LockKeyhole /><h3>{title}</h3><p>{phase === 'sellLocked' || sealed ? '全部玩家确认后自动揭晓。' : '请稍候，房产与行动将随牌局同步。'}</p></div>;

  const board = <section className={styles.board} data-fs-board data-game-scroll-region="forsale-property-stage"><header className={styles.boardTitle} data-fs-protected><div><small>{buying ? phase === 'buyResult' ? '本轮房产归属' : '本轮房产预览' : phase === 'sellSelect' || phase === 'sellLocked' ? '你的暗牌选择' : selling ? '本轮出售结果' : '你的房产街区'}</small><h2>{figure && !sealed ? playProperty(figure).name : phase === 'bridge' ? '把眼光，变成回报' : '选一处好房产'}</h2></div><span>{figure && !sealed ? `等级 ${String(figure).padStart(2, '0')}` : <Home size={18} />}</span></header>
    <div className={styles.hero} data-fs-hero data-reveal-stage={sealed ? 'sealed' : 'revealed'}>{figure && !sealed ? <><span className={styles.watermark}>{String(figure).padStart(2, '0')}</span><div className={`${styles.heroArt} ${phase === 'sellReveal' && revealKey && !reduced ? styles.revealing : ''}`} key={`${figure}:${sealed}`}><PlayArtwork value={figure} /></div><i className={styles.orbit} /><i className={styles.orbitOuter} />
      {(figureOwner || trade) && <span className={styles.ownerBadge}><Check size={13} />{trade ? `${trade.playerID === data.playerId ? '你' : playerLabel(trade.playerID, d.players)} · ${chequeMoney(trade.amount)}` : figureOwner === data.playerId ? '已加入你的房产' : `${playerLabel(figureOwner!, d.players)}已获得`}</span>}</>
      : <div className={styles.emptyHero}><LockKeyhole size={48} /><b>{sealed ? '所有暗牌已锁定' : phase === 'sellSelect' ? '选择一张房产' : '准备下一程好买卖'}</b><small>{sealed ? '正在揭晓本轮支票' : '点下方房产，查看完整插画与等级'}</small></div>}</div>
    <div ref={galleryRef} className={styles.gallery} tabIndex={0} role="group" aria-label={buying ? '本轮房产预览' : '你的房产选择'} data-game-scroll-region="x">{gallery.map(value => <button key={value} type="button" data-fs-property={value} className={`${styles.thumb} ${figure === value ? styles.focusedThumb : ''} ${owners.has(value) ? styles.ownedThumb : ''}`}
      aria-label={phase === 'sellSelect' ? `选择${value}号房产` : `预览${value}号房产，${playProperty(value).name}`} aria-pressed={phase === 'sellSelect' ? interaction.property === value || self?.lockedProperty === value : figure === value}
      disabled={phase === 'sellSelect' && (!enabled || !!self?.locked)} onClick={() => phase === 'sellSelect' ? interaction.setProperty(interaction.property === value ? undefined : value) : setFocused(value)} data-click-sound="false"><PlayArtwork value={value} small /><b>{String(value).padStart(2, '0')}</b>{owners.has(value) && <Check className={styles.thumbCheck} size={12} />}</button>)}</div>
    <p className={styles.boardNote}>{buying ? '退出拿最小 · 留到最后拿最大' : selling ? '暗牌锁定后不能更换' : '房产与余币来自真实牌局'}</p></section>;

  return <section ref={root} className={styles.root}><GameMatchViewport variant="table" className={styles.scene} actions={mobile ? primary : undefined}
    topbar={<GameMatchTopbar onBack={onLeave} backLabel="离开对局" kicker="FOR SALE · 房间号" title={data.roomID} status={wallet} actions={[
      { id: 'activity', label: '公开记录', icon: <History size={18} />, onAction: () => open('log') },
      { id: 'rules', label: '桌边规则', icon: <CircleHelp size={20} />, onAction: () => open('rules') },
    ]} />}><div className={styles.play} data-testid="forsale-play" data-game-play-content data-game-match-flow="column">
      <div className={styles.phase} data-fs-protected><span className={buying || phase === 'bridge' ? styles.activePhase : ''}>竞价购房</span><ArrowRight size={12} /><span className={selling ? styles.activePhase : ''}>暗牌出售</span><b>{d.round}/{d.totalRounds} 轮</b>{countdown && <span className={styles.phaseTimer}><GameMobileTopbarCountdown>{countdown}</GameMobileTopbarCountdown></span>}</div>
      <div className={styles.players} role="region" aria-label="玩家列表" tabIndex={0} data-game-match-peer data-game-scroll-region="x">{order.map(id => {
        const value = data.playerData[id], own = id === data.playerId, active = auction ? d.currentPlayer === id : phase === 'sellSelect' && own && !value?.locked;
        const content = <><PlayerAvatar name={playerName(id, d.players)} avatar={d.players[id]?.avatar} ai={d.players[id]?.ai} size={25} /><span className={styles.playerName} data-fs-protected>{own ? `${playerLabel(id, d.players)} · 你` : playerLabel(id, d.players)}</span><span className={styles.playerFacts} data-fs-protected><b>{selling ? phase === 'sellReveal' || phase === 'end' ? '已售出' : value?.locked ? '已锁定' : '选择中' : value?.passed ? `获 ${value.wonProperty ?? '—'} 号` : `${value?.bid ?? 0} 枚`}</b><span>{selling ? <ReceiptText size={11} /> : <Home size={11} />}{selling ? value?.chequeCount ?? 0 : value?.propertyCount ?? 0}{own && <ArrowRight size={11} />}</span></span></>;
        const className = `${styles.player} ${active ? styles.currentPlayer : ''} ${events.some(e => e.playerID === id) && !reduced ? styles.playerPulse : ''}`;
        return own ? <button key={id} type="button" className={className} data-fs-player={id} aria-label={`查看我的房产与支票，${value?.propertyCount ?? 0} 处房产`} onClick={() => open('assets')}>{content}</button>
          : <div key={id} className={className} data-fs-player={id} aria-current={active ? 'true' : undefined}>{content}</div>;
      })}</div>
      <div className={styles.table} data-game-match-body><GameBoardActionLayout label="For Sale 牌桌与行动" variant="sidebar" actionBudget={{ normal: detailBudget, compact: 100 }} board={board}
        actions={mobile ? <GameScrollRegion name="forsale-action-details" aria-label="当前行动详情" className={styles.actionDetails}>{detail}{session.feedback && <p className={styles.feedback} role="alert">{session.feedback}</p>}</GameScrollRegion>
          : <GameActionPanel name="forsale-action-details" label="当前行动" className={styles.actionPanel} primary={primary}><h2 className={styles.actionTitle}>{title}</h2>{detail}{session.feedback && <p className={styles.feedback} role="alert">{session.feedback}</p>}</GameActionPanel>} /></div>
    </div></GameMatchViewport><PlayParticles events={events} reduced={reduced} selfID={data.playerId} root={root} />
    {panel && <ResponsiveDialog title={panel === 'pass' ? '这轮收手，也是一笔好买卖。' : panel === 'assets' ? '我的房产与支票' : panel === 'rules' ? '桌边规则卡' : '公开记录'}
      onClose={close} themeClassName={styles.dialogTheme} footer={panel === 'pass' ? <><ActionButton onClick={close}>继续竞价</ActionButton><ActionButton variant="primary" pending={!!session.pending} disabled={!canPass} onClick={confirmPass}>确认退出本轮</ActionButton></> : <ActionButton onClick={close}>回到牌桌</ActionButton>}>
      {panel === 'pass' && <><p>退出本轮后，获得剩余最小房产；最后留场者获得最大的房产。</p><div className={styles.passProperty}>{d.propertyMarket[0] && <PlayArtwork value={d.propertyMarket[0]} />}<b>{d.propertyMarket[0] ?? '—'} 号 · {d.propertyMarket[0] ? playProperty(d.propertyMarket[0]).name : '房产'}</b></div><div className={styles.refund}><span>已暂押<b>{self?.bid ?? 0} 枚</b></span><span>退回钱包<b>{refund(self?.bid ?? 0)} 枚</b></span><span>实际支出<b>{(self?.bid ?? 0) - refund(self?.bid ?? 0)} 枚</b></span></div></>}
      {panel === 'assets' && <><p>持有 {self?.propertyCount ?? 0} 处房产 · {self?.chequeCount ?? 0} 张支票</p><div className={styles.assets}>{self?.properties?.map(value => <article key={value}><PlayArtwork value={value} small /><b>{value} 号 · {playProperty(value).name}</b></article>)}</div>{!self?.propertyCount && <p>每轮结束后，获得的房产会出现在这里。</p>}<div className={styles.assetCheques}>{self?.cheques?.map((value, i) => <Cheque key={`${value}:${i}`} value={value} />)}</div></>}
      {panel === 'rules' && <><p>3–6 人经典局，实际人数决定金币和轮数。</p><p>购房时轮流出总价，至少比当前最高价多 1 枚，只补与自己已暂押金额的差额。</p><p>退出获得场上剩余最小房产，退回已暂押金币的一半，向上取整；最后留场获得最大房产，支付全部总出价。</p><p>出售时每人暗选一张房产，锁定后不能更换。全部确认后，按房产等级从低到高匹配支票从低到高。</p><p>支票与余币共同计分；超时由服务端公平 AI 处理。</p></>}
      {panel === 'log' && <div className={styles.logs}>{d.actionLog.slice().reverse().map(action => <p key={action.id}><b>{playerLabel(action.playerID, d.players)}</b> · {action.kind === 'bid' ? `出价 ${action.amount} 枚` : action.kind === 'pass' ? `退出，获 ${action.property} 号，实付 ${action.paid} 枚` : action.kind === 'winAuction' ? `落槌，获 ${action.property} 号，实付 ${action.paid} 枚` : action.kind === 'lockSale' ? '已锁定暗牌' : action.kind === 'sell' ? `${action.property} 号售得 ${chequeMoney(action.cheque ?? 0)}` : '进入下一阶段'}</p>)}</div>}
    </ResponsiveDialog>}
  </section>;
};
