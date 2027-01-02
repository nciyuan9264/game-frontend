import { gameMusicForPath, type GameMusicTrack } from './musicTracks';

export const MUSIC_PREFERENCES_KEY = 'gamebus.music.preferences.v1';
export const MUSIC_OWNER_KEY = 'gamebus.music.owner.v1';
export type MusicPlayback = 'waiting' | 'loading' | 'playing' | 'paused' | 'error';
export interface GameMusicState {
  track?: GameMusicTrack;
  enabled: boolean;
  volume: number;
  playback: MusicPlayback;
  panelOpen: boolean;
  otherTab: boolean;
}
interface Deck {
  audio: HTMLAudioElement;
  gain?: GainNode;
  source?: MediaElementAudioSourceNode;
}
interface PlayerOptions {
  storage?: Storage;
  createAudio?: () => HTMLAudioElement;
  createContext?: () => AudioContext | undefined;
  initialPath?: string;
}
const boundedVolume = (value: unknown) => typeof value === 'number' && Number.isFinite(value)
  ? Math.max(0, Math.min(1, value)) : 0.25;
const browserStorage = () => {
  try { return typeof window === 'undefined' ? undefined : window.localStorage; }
  catch { return undefined; }
};
const browserContext = () => {
  const Constructor = window.AudioContext
    || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return Constructor ? new Constructor({ latencyHint: 'playback' }) : undefined;
};

/** One streaming player for the whole application; game navigation never owns audio. */
export class GameMusicPlayer {
  private state: GameMusicState;
  private listeners = new Set<() => void>();
  private storage: Storage | undefined;
  private createAudio: () => HTMLAudioElement;
  private createContext: () => AudioContext | undefined;
  private context?: AudioContext;
  private deck?: Deck;
  private retiring = new Map<Deck, ReturnType<typeof setTimeout>>();
  private generation = 0;
  private interacted = false;
  private visible = true;
  private mounted = false;
  private heartbeat?: ReturnType<typeof setInterval>;
  private owner = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  constructor(options: PlayerOptions = {}) {
    this.storage = options.storage ?? browserStorage();
    this.createAudio = options.createAudio ?? (() => new Audio());
    this.createContext = options.createContext ?? browserContext;
    let preferences: { enabled?: unknown; volume?: unknown } = {};
    try { preferences = JSON.parse(this.storage?.getItem(MUSIC_PREFERENCES_KEY) ?? '{}') ?? {}; }
    catch { /* Private mode and old preferences retain the defaults. */ }
    this.state = {
      track: gameMusicForPath(options.initialPath ?? (typeof window === 'undefined' ? '' : window.location.pathname)),
      enabled: typeof preferences.enabled === 'boolean' ? preferences.enabled : true,
      volume: boundedVolume(preferences.volume), playback: 'waiting', panelOpen: false, otherTab: false,
    };
  }
  getSnapshot = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  private update(change: Partial<GameMusicState>) {
    if (Object.entries(change).every(([key, value]) => this.state[key as keyof GameMusicState] === value)) return;
    this.state = { ...this.state, ...change };
    this.listeners.forEach(listener => listener());
  }
  private savePreferences() {
    try { this.storage?.setItem(MUSIC_PREFERENCES_KEY, JSON.stringify({ enabled: this.state.enabled, volume: this.state.volume })); }
    catch { /* Playback remains usable if browser storage is unavailable. */ }
  }
  private readOwner(): { id: string; at: number } | undefined {
    try {
      const owner = JSON.parse(this.storage?.getItem(MUSIC_OWNER_KEY) ?? 'null');
      if (owner && typeof owner.id === 'string' && typeof owner.at === 'number' && Date.now() - owner.at < 12_000) return owner;
    } catch { /* Another tab can be using an older storage format. */ }
    return undefined;
  }
  private claim() {
    try { this.storage?.setItem(MUSIC_OWNER_KEY, JSON.stringify({ id: this.owner, at: Date.now() })); }
    catch { /* Single-tab playback does not depend on storage. */ }
    this.update({ otherTab: false });
  }
  private release() {
    try { if (this.readOwner()?.id === this.owner) this.storage?.removeItem(MUSIC_OWNER_KEY); }
    catch { /* Browser storage can be blocked. */ }
  }
  private level(deck: Deck, value: number) {
    if (deck.gain && this.context) {
      deck.gain.gain.cancelScheduledValues(this.context.currentTime);
      deck.gain.gain.setTargetAtTime(value, this.context.currentTime, 0.12);
    } else deck.audio.volume = value;
  }
  private discard(deck: Deck) {
    deck.audio.pause();
    deck.audio.removeAttribute('src');
    deck.audio.load();
    deck.source?.disconnect();
    deck.gain?.disconnect();
  }
  private retire(deck: Deck) {
    this.level(deck, 0);
    if (!deck.gain) { this.discard(deck); return; }
    const timer = setTimeout(() => { this.retiring.delete(deck); this.discard(deck); }, 650);
    this.retiring.set(deck, timer);
  }
  private clearRetiring() {
    this.retiring.forEach((timer, deck) => { clearTimeout(timer); this.discard(deck); });
    this.retiring.clear();
  }
  setPath = (pathname: string) => {
    const track = gameMusicForPath(pathname);
    if (track?.gameType === this.state.track?.gameType) return;
    this.generation++;
    // A rapid route change cannot accumulate multiple fading tracks.
    this.clearRetiring();
    if (this.deck) this.retire(this.deck);
    this.deck = undefined;
    this.update({ track, panelOpen: false, playback: this.state.enabled ? 'waiting' : 'paused' });
    if (!track) { this.release(); return; }
    this.play();
  };
  openPanel = () => this.update({ panelOpen: true });
  closePanel = () => this.update({ panelOpen: false });
  setVolume = (volume: number) => {
    this.update({ volume: boundedVolume(volume) });
    this.savePreferences();
    if (this.deck) this.level(this.deck, this.state.volume);
  };
  setEnabled = (enabled: boolean) => {
    this.update({ enabled });
    this.savePreferences();
    if (enabled) this.requestPlay();
    else { this.pause(); this.release(); }
  };
  requestPlay = () => {
    this.interacted = true;
    if (!this.state.track || !this.state.enabled || !this.visible) return;
    this.claim();
    // Safari may keep a resume requested during navigation pending until a gesture.
    if (this.context?.state === 'suspended') void this.context.resume().catch(() => undefined);
    if (this.state.playback === 'error') this.deck?.audio.load();
    this.play();
  };
  setVisible = (visible: boolean) => {
    this.visible = visible;
    if (!visible) { this.pause(); this.release(); }
    else this.play();
  };
  private pause() {
    this.generation++;
    this.deck?.audio.pause();
    this.clearRetiring();
    this.update({ playback: 'paused' });
  }
  private play() {
    if (!this.state.track || !this.state.enabled || !this.visible || !this.interacted) return;
    const owner = this.readOwner();
    if (owner && owner.id !== this.owner) { this.pause(); this.update({ otherTab: true }); return; }
    if (this.state.playback === 'playing' || this.state.playback === 'loading') return;
    this.claim();
    try {
      if (!this.context || this.context.state === 'closed') this.context = this.createContext();
      const resumed = this.context?.state === 'suspended' ? this.context.resume() : Promise.resolve();
      if (!this.deck) {
        const audio = this.createAudio();
        audio.preload = 'auto'; audio.loop = true; audio.src = this.state.track.url;
        const deck: Deck = { audio };
        if (this.context) {
          deck.source = this.context.createMediaElementSource(audio);
          deck.gain = this.context.createGain(); deck.gain.gain.value = 0;
          deck.source.connect(deck.gain); deck.gain.connect(this.context.destination);
          audio.volume = 1;
        } else audio.volume = this.state.volume;
        audio.addEventListener('error', () => {
          if (this.deck !== deck) return;
          this.pause(); this.release(); this.update({ playback: 'error' });
        });
        this.deck = deck;
      }
      const deck = this.deck, generation = ++this.generation;
      this.update({ playback: 'loading' });
      void Promise.all([Promise.resolve(deck.audio.play()), resumed]).then(() => {
        if (generation !== this.generation || deck !== this.deck || !this.visible || !this.state.enabled) {
          // A retired deck may finish its fade; a hidden or muted deck must stop.
          if ((!this.retiring.has(deck) && deck !== this.deck) || !this.visible || !this.state.enabled || this.state.playback === 'paused') deck.audio.pause();
          return;
        }
        this.level(deck, this.state.volume);
        this.update({ playback: 'playing' });
      }, error => {
        if (generation !== this.generation || deck !== this.deck) return;
        deck.audio.pause();
        this.release();
        this.update({ playback: error?.name === 'NotAllowedError' ? 'waiting' : 'error' });
      });
    } catch { this.release(); this.update({ playback: 'error' }); }
  }
  private gesture = (event: Event) => {
    if (!event.isTrusted || !this.state.enabled || this.state.playback === 'error') return;
    this.requestPlay();
  };
  private visibility = () => this.setVisible(document.visibilityState !== 'hidden');
  private storageChanged = (event: StorageEvent) => {
    if (event.key === MUSIC_PREFERENCES_KEY) {
      try {
        const preferences = JSON.parse(event.newValue ?? '{}');
        if (typeof preferences.enabled === 'boolean') this.update({ enabled: preferences.enabled });
        this.update({ volume: boundedVolume(preferences.volume) });
        if (this.deck) this.level(this.deck, this.state.volume);
        if (!this.state.enabled) { this.pause(); this.release(); } else this.play();
      } catch { /* Ignore corrupt writes from another tab. */ }
    }
    if (event.key === MUSIC_OWNER_KEY) {
      const owner = this.readOwner();
      if (owner && owner.id !== this.owner) { this.pause(); this.update({ otherTab: true }); }
      else { this.update({ otherTab: false }); this.play(); }
    }
  };
  mount = () => {
    if (this.mounted) return;
    this.mounted = true;
    this.visible = document.visibilityState !== 'hidden';
    document.addEventListener('pointerdown', this.gesture, { capture: true, passive: true });
    document.addEventListener('keydown', this.gesture, { capture: true });
    document.addEventListener('visibilitychange', this.visibility);
    window.addEventListener('storage', this.storageChanged);
    window.addEventListener('pagehide', this.onPageHide);
    this.heartbeat = setInterval(() => {
      if (this.state.playback === 'playing') {
        const owner = this.readOwner();
        if (owner && owner.id !== this.owner) { this.pause(); this.update({ otherTab: true }); }
        else this.claim();
      }
    }, 4000);
    this.play();
  };
  private onPageHide = () => { this.pause(); this.release(); };
  dispose = () => {
    this.mounted = false;
    clearInterval(this.heartbeat);
    document.removeEventListener('pointerdown', this.gesture, { capture: true });
    document.removeEventListener('keydown', this.gesture, { capture: true });
    document.removeEventListener('visibilitychange', this.visibility);
    window.removeEventListener('storage', this.storageChanged);
    window.removeEventListener('pagehide', this.onPageHide);
    this.pause(); this.release();
    if (this.deck) this.discard(this.deck);
    this.deck = undefined;
    if (this.context && this.context.state !== 'closed') void this.context.close().catch(() => undefined);
    this.context = undefined;
  };
}

export const gameMusicPlayer = new GameMusicPlayer();
