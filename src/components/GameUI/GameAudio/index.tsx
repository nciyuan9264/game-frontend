import { useEffect } from 'react';
import { useInRouterContext } from 'react-router-dom';
import { GameMusic } from './GameMusic';
import { createUiClickPlayer } from './uiClickAudio';
import {
  resolveClickEventSound,
  type ClickSound,
  type ClickSoundPlayer,
} from '../ClickFeedback';

export type GameSound =
  | 'ui-click'
  | 'button-click'
  | 'tab-click'
  | 'game-select'
  | 'game-place'
  | 'game-confirm'
  | 'game-resource'
  | 'tile-select'
  | 'tile-place'
  | 'create-company'
  | 'stock-buy'
  | 'cantstop-roll-a'
  | 'cantstop-roll-b'
  | 'cantstop-land'
  | 'cantstop-select'
  | 'cantstop-advance'
  | 'cantstop-bank'
  | 'cantstop-summit'
  | 'cantstop-bust'
  | 'cantstop-victory'
  | 'yahtzee-roll-a'
  | 'yahtzee-roll-b'
  | 'yahtzee-land'
  | 'yahtzee-hold'
  | 'yahtzee-pattern'
  | 'yahtzee-pattern-strong'
  | 'yahtzee-five-kind'
  | 'yahtzee-victory';

interface SoundDefinition {
  url: string;
  volume: number;
}

const soundDefinitions: Record<GameSound, SoundDefinition> = {
  'ui-click': { url: '/game-sounds/ui-click.wav', volume: 0.3 },
  'button-click': { url: '/game-sounds/button-click.mp3', volume: 0.5 },
  'tab-click': { url: '/game-sounds/tab-click.mp3', volume: 0.5 },
  'game-select': { url: '/game-sounds/tile-select.mp3', volume: 0.5 },
  'game-place': { url: '/game-sounds/tile-place.mp3', volume: 0.5 },
  'game-confirm': { url: '/game-sounds/create-company.mp3', volume: 0.5 },
  'game-resource': { url: '/game-sounds/stock-buy.mp3', volume: 0.5 },
  'tile-select': { url: '/game-sounds/tile-select.mp3', volume: 0.5 },
  'tile-place': { url: '/game-sounds/tile-place.mp3', volume: 0.5 },
  'create-company': { url: '/game-sounds/create-company.mp3', volume: 0.5 },
  'stock-buy': { url: '/game-sounds/stock-buy.mp3', volume: 0.5 },
  'cantstop-roll-a': { url: '/game-sounds/yahtzee/roll-a.wav', volume: 0.3 },
  'cantstop-roll-b': { url: '/game-sounds/yahtzee/roll-b.wav', volume: 0.3 },
  'cantstop-land': { url: '/game-sounds/yahtzee/land-full.wav', volume: 0.3 },
  'cantstop-select': { url: '/game-sounds/yahtzee/hold.wav', volume: 0.3 },
  'cantstop-advance': { url: '/game-sounds/cantstop/advance.wav', volume: 0.3 },
  'cantstop-bank': { url: '/game-sounds/yahtzee/pattern.wav', volume: 0.3 },
  'cantstop-summit': { url: '/game-sounds/yahtzee/pattern-strong.wav', volume: 0.3 },
  'cantstop-bust': { url: '/game-sounds/cantstop/bust.wav', volume: 0.3 },
  'cantstop-victory': { url: '/game-sounds/yahtzee/victory.wav', volume: 0.3 },
  'yahtzee-roll-a': { url: '/game-sounds/yahtzee/roll-a.wav', volume: 0.3 },
  'yahtzee-roll-b': { url: '/game-sounds/yahtzee/roll-b.wav', volume: 0.3 },
  'yahtzee-land': { url: '/game-sounds/yahtzee/land-full.wav', volume: 0.3 },
  'yahtzee-hold': { url: '/game-sounds/yahtzee/hold.wav', volume: 0.3 },
  'yahtzee-pattern': { url: '/game-sounds/yahtzee/pattern.wav', volume: 0.3 },
  'yahtzee-pattern-strong': { url: '/game-sounds/yahtzee/pattern-strong.wav', volume: 0.3 },
  'yahtzee-five-kind': { url: '/game-sounds/yahtzee/yahtzee.wav', volume: 0.3 },
  'yahtzee-victory': { url: '/game-sounds/yahtzee/victory.wav', volume: 0.3 },
};

const audioCache = new Map<string, HTMLAudioElement>();
let sharedContext: AudioContext | undefined;
const getSharedContext = () => {
  if (sharedContext && sharedContext.state !== 'closed') return sharedContext;
  if (typeof window === 'undefined') return undefined;
  const Constructor = window.AudioContext
    || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (Constructor) sharedContext = new Constructor({ latencyHint: 'interactive' });
  return sharedContext;
};
const bufferedPlayers = new Map<string, ReturnType<typeof createUiClickPlayer>>();
const getBufferedPlayer = (definition: SoundDefinition) => {
  let player = bufferedPlayers.get(definition.url);
  if (!player) {
    player = createUiClickPlayer(definition, getSharedContext);
    bufferedPlayers.set(definition.url, player);
  }
  return player;
};
const uiClickPlayer = getBufferedPlayer(soundDefinitions['ui-click']);
const isGameCue = (sound: string) => sound.startsWith('yahtzee-') || sound.startsWith('cantstop-');
const isBufferedSound = (sound: string) => sound === 'ui-click' || isGameCue(sound);
const defaultSounds = (Object.keys(soundDefinitions) as GameSound[]).filter(sound => !isGameCue(sound));

const canUseAudio = () => (
  typeof Audio !== 'undefined'
  && !(typeof navigator !== 'undefined' && navigator.userAgent.includes('jsdom'))
);

const getOrCreateAudio = (definition: SoundDefinition) => {
  const cachedAudio = audioCache.get(definition.url);
  if (cachedAudio) return cachedAudio;

  const audio = new Audio();
  audio.preload = 'auto';
  audio.src = definition.url;
  audio.volume = definition.volume;
  audioCache.set(definition.url, audio);
  audio.load();
  return audio;
};

export const preloadGameSounds = (sounds: readonly GameSound[] = defaultSounds) => {
  if (!canUseAudio()) return;

  const definitionsByUrl = new Map(
    sounds.map(sound => [soundDefinitions[sound].url, { sound, definition: soundDefinitions[sound] }]),
  );
  definitionsByUrl.forEach(({ sound, definition }) => {
    try {
      if (isBufferedSound(sound)) void getBufferedPlayer(definition).preload();
      getOrCreateAudio(definition);
    } catch {
      // A failed preload should not prevent the application from starting.
    }
  });
};

export const playGameSound: ClickSoundPlayer = (sound: ClickSound) => {
  if (!canUseAudio()) return;
  const definition = soundDefinitions[sound as GameSound];
  if (!definition) return;
  try {
    if (isBufferedSound(sound)) {
      const player = getBufferedPlayer(definition);
      void player.preload();
      player.unlock();
      if (player.play()) {
        const fallback = audioCache.get(definition.url);
        if (fallback && !fallback.paused) fallback.pause();
        return;
      }
    }
    const audio = getOrCreateAudio(definition);
    if (isBufferedSound(sound) && audio.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
    audio.volume = definition.volume;
    audio.currentTime = 0;
    const result = audio.play();
    void result.catch(() => undefined);
  } catch {
    // Browsers can reject audio until the user has interacted with the page.
  }
};

export const stopGameSound = (sound: GameSound) => {
  const definition = soundDefinitions[sound];
  bufferedPlayers.get(definition.url)?.stop();
  audioCache.get(definition.url)?.pause();
};

export function GameAudio({
  soundPlayer = playGameSound,
}: {
  soundPlayer?: ClickSoundPlayer;
}) {
  const inRouter = useInRouterContext();
  useEffect(() => {
    preloadGameSounds();

    const handleClick = (event: Event) => {
      const sound = resolveClickEventSound(event);
      if (sound) soundPlayer(sound);
    };
    document.addEventListener('click', handleClick, { capture: true, passive: true });
    document.addEventListener('pointerdown', uiClickPlayer.unlock, { capture: true, passive: true });
    return () => {
      document.removeEventListener('click', handleClick, { capture: true });
      document.removeEventListener('pointerdown', uiClickPlayer.unlock, { capture: true });
    };
  }, [soundPlayer]);

  return inRouter ? <GameMusic /> : null;
}
