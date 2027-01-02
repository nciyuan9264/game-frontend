import { useSyncExternalStore } from 'react';
import { Music2, VolumeX } from 'lucide-react';
import { gameMusicPlayer } from './musicPlayer';
import styles from './music.module.less';

export function GameMusicControl() {
  const state = useSyncExternalStore(gameMusicPlayer.subscribe, gameMusicPlayer.getSnapshot, gameMusicPlayer.getSnapshot);
  if (!state.track) return null;
  const Icon = !state.enabled || state.volume === 0 ? VolumeX : Music2;
  return <button type="button" className={styles.control} data-game-music-control data-game-shell-music
    aria-label="音乐设置" title="音乐设置" aria-haspopup="dialog" aria-expanded={state.panelOpen}
    onClick={gameMusicPlayer.openPanel}><Icon size={21} strokeWidth={1.8} /></button>;
}
