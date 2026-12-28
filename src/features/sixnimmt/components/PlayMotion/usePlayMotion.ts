import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { SixNimmtPlacement } from '@/api/generated/game-platform';
import type { GameSnapshot } from '../../model/session';
import { isMyRowChoice } from '../../model/selectors';
import { confirmedResolution, resolutionScenes, type PlacementScene, type PlayStyle } from './model';
import type { EffectBox, EffectsAPI } from './Effects';

export function useMotionPreference() {
  const [reduced, setReduced] = useState(() => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => { if (typeof matchMedia !== 'function') return; const media = matchMedia('(prefers-reduced-motion: reduce)'), update = () => setReduced(media.matches); media.addEventListener('change', update); return () => media.removeEventListener('change', update); }, []);
  return reduced;
}
export interface ActivePlacement { key: string; placement: SixNimmtPlacement; stage: 'flight' | 'collect' | 'land'; replay: boolean }
const nextFrame = () => new Promise<void>(resolve => { let done = false; const finish = () => { if (!done) { done = true; resolve(); } }; requestAnimationFrame(() => requestAnimationFrame(finish)); setTimeout(finish, 80); });
export function usePlayMotion(data: GameSnapshot, style: PlayStyle, connected: boolean, epoch: number) {
  const root = useRef<HTMLDivElement>(null), effects = useRef<EffectsAPI>(null), previous = useRef<{ data: GameSnapshot; epoch: number; connected: boolean }>();
  const [rootNode, setRootNode] = useState<HTMLDivElement | null>(null);
  const bindRoot = useCallback((node: HTMLDivElement | null) => { (root as { current: HTMLDivElement | null }).current = node; setRootNode(node); }, []);
  const latest = useRef(data); latest.current = data;
  const reduced = useMotionPreference(), preference = useRef({ reduced, style }); preference.current = { reduced, style };
  const queue = useRef<{ scene: PlacementScene; replay: boolean }[]>([]), running = useRef(false), generation = useRef(0);
  const [active, setActive] = useState<ActivePlacement>(), [notice, setNotice] = useState<{ key: string; playerID: string; card: number; penalty: number; kind: string }>();
  const pending = !!connected && !reduced && !document.hidden && !isMyRowChoice(data) && !!previous.current?.connected && previous.current.epoch === epoch && !!confirmedResolution(previous.current.data, data);
  const lockOrigin = useRef<{ card: number; box: EffectBox }>();
  const box = useCallback((selector: string, fallback?: EffectBox): EffectBox => {
    const parent = root.current?.getBoundingClientRect(), node = root.current?.querySelector<HTMLElement>(selector), rect = node?.getBoundingClientRect();
    return rect && parent && rect.width && rect.height && rect.right > parent.left && rect.left < parent.right && rect.bottom > parent.top && rect.top < parent.bottom ? { x: rect.left - parent.left, y: rect.top - parent.top, width: rect.width, height: rect.height } : fallback ?? { x: 60, y: 80, width: 40, height: 56 };
  }, []);
  const stop = useCallback(() => { generation.current++; queue.current = []; running.current = false; effects.current?.cancel(); setActive(undefined); setNotice(undefined); }, []);
  const run = useCallback(async () => {
    if (running.current || !queue.current.length) return;
    running.current = true; const token = generation.current; let ownScene: PlacementScene | undefined; let replaying = false;
    while (queue.current.length && token === generation.current) {
      const { scene, replay } = queue.current.shift()!, placement = scene.placement; replaying = replay; if (placement.playerID === latest.current.playerId) ownScene = scene;
      if (document.hidden || preference.current.reduced) break;
      setActive({ key: scene.key, placement, stage: 'flight', replay });
      await nextFrame(); if (token !== generation.current) return;
      const row = box('[data-sn-row="' + placement.rowIndex + '"]'), target = box('[data-sn-slot="' + placement.rowIndex + '-' + (placement.kind === 'sixth' ? 4 : scene.slot) + '"]', row);
      const origin = box('[data-sn-queue-card="' + placement.card + '"]', box('[data-sn-player="' + CSS.escape(placement.playerID) + '"]', row));
      await effects.current?.fly(placement.card, origin, target);
      if (token !== generation.current) return;
      if (placement.kind !== 'place') {
        setActive({ key: scene.key, placement, stage: 'collect', replay });
        setNotice({ key: scene.key, playerID: placement.playerID, card: placement.card, penalty: placement.penalty, kind: placement.kind });
        effects.current?.burst(target, 'penalty');
        const score = box('[data-sn-score="' + CSS.escape(placement.playerID) + '"]', row);
        await Promise.all(placement.collectedCards.map((card, index) => effects.current?.fly(card, box('[data-sn-slot="' + placement.rowIndex + '-' + index + '"]', row), score, true)));
        if (token !== generation.current) return;
        await effects.current?.fly(placement.card, target, box('[data-sn-slot="' + placement.rowIndex + '-0"]', row));
      }
      if (token !== generation.current) return;
      setActive({ key: scene.key, placement, stage: 'land', replay }); effects.current?.burst(target, 'land');
      await nextFrame();
    }
    if (token === generation.current) { if (!replaying && ownScene?.placement.penalty === 0 && latest.current.roomData.lastResolution?.complete) { effects.current?.burst(box('[data-sn-score="' + CSS.escape(latest.current.playerId) + '"]'), 'safe'); setNotice({ key: ownScene.key, playerID: latest.current.playerId, card: ownScene.placement.card, penalty: 0, kind: 'safe' }); } if (['roundEnd', 'end'].includes(latest.current.roomData.gameStatus)) await new Promise(resolve => setTimeout(resolve, 500)); if (token === generation.current) { running.current = false; setActive(undefined); } }
  }, [box]);
  useLayoutEffect(() => {
    const before = previous.current; previous.current = { data, epoch, connected };
    if (!before || !connected || !before.connected || before.epoch !== epoch || before.data.matchID !== data.matchID || before.data.roomData.roundNo !== data.roomData.roundNo || reduced || document.hidden || isMyRowChoice(data)) { stop(); return; }
    const lock = data.privateData.lockedCard;
    if (lock != null && lock !== before.data.privateData.lockedCard && lockOrigin.current?.card === lock) { effects.current?.burst(lockOrigin.current.box, 'lock'); lockOrigin.current = undefined; }
    const batch = confirmedResolution(before.data, data);
    if (batch) { queue.current.push(...batch.scenes.map(scene => ({ scene, replay: false }))); void run(); }
  }, [data, connected, epoch, reduced, run, stop]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(undefined), 2000); return () => clearTimeout(timer); }, [notice]);
  useEffect(() => {
    const node = rootNode; if (!node) return;
    let size: string | undefined;
    const observer = new ResizeObserver(entries => { const rect = entries[0]?.contentRect, next = rect ? rect.width + ':' + rect.height : ''; if (size != null && next !== size) stop(); size = next; }); observer.observe(node);
    const hide = () => { if (document.hidden) { previous.current = undefined; stop(); } }; document.addEventListener('visibilitychange', hide);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', hide); generation.current++; effects.current?.cancel(); };
  }, [stop, rootNode]);
  const captureLock = (card: number) => { lockOrigin.current = { card, box: box('[data-sn-hand-card="' + card + '"]') }; };
  const replay = () => { const resolution = latest.current.roomData.lastResolution; if (!resolution?.complete || !resolution.placements.length || isMyRowChoice(latest.current)) return; stop(); queue.current = resolutionScenes(resolution).map(scene => ({ scene: { ...scene, key: scene.key + ':replay:' + generation.current }, replay: true })); void run(); };
  return { root: bindRoot, effects, active, pending, notice, reduced, stop, captureLock, replay, canReplay: !reduced && !!data.roomData.lastResolution?.complete && !!data.roomData.lastResolution.placements.length };
}
