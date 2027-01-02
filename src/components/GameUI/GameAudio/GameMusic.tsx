import { useEffect, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { Music2, Pause, Play } from 'lucide-react';
import type { GameUIID } from '@/features/game-core/ui/types';
import { ResponsiveDialog } from '../ResponsiveDialog';
import { ActionButton } from '../ActionButton';
import { gameMusicPlayer } from './musicPlayer';
import styles from './music.module.less';

export function GameMusic() {
  const { pathname } = useLocation();
  const state = useSyncExternalStore(gameMusicPlayer.subscribe, gameMusicPlayer.getSnapshot, gameMusicPlayer.getSnapshot);
  useEffect(() => { gameMusicPlayer.mount(); return gameMusicPlayer.dispose; }, []);
  useEffect(() => { gameMusicPlayer.setPath(pathname); }, [pathname]);
  if (!state.panelOpen || !state.track) return null;
  const playing = state.enabled && (state.playback === 'playing' || state.playback === 'loading');
  const status = !state.enabled ? '音乐已暂停。' : state.otherTab ? '另一个游戏页面正在播放。'
    : state.playback === 'error' ? '音乐暂时无法播放，请重试。'
      : state.playback === 'waiting' ? '点击播放，开始本场配乐。'
          : state.playback === 'loading' ? '正在加载音乐…' : '本场配乐';
  return <ResponsiveDialog title="背景音乐" gameType={state.track.gameType as GameUIID}
    onClose={gameMusicPlayer.closePanel} hideMusicControl placement="adaptive"
    footer={<ActionButton onClick={gameMusicPlayer.closePanel}>完成</ActionButton>}>
    <div className={styles.settings} data-game-music-settings>
      <div className={styles.track}><Music2 size={24} /><div><strong>{state.track.title}</strong>
        <span>Kevin MacLeod</span></div></div>
      <p className={styles.status} role="status">{status}</p>
      <ActionButton variant="quiet" onClick={() => playing ? gameMusicPlayer.setEnabled(false) : gameMusicPlayer.setEnabled(true)}>
        {playing ? <Pause size={18} /> : <Play size={18} />}
        {playing ? '暂停音乐' : state.playback === 'error' ? '重新播放' : state.otherTab ? '在此页面播放' : '播放音乐'}
      </ActionButton>
      <label className={styles.volume}><span>音乐音量 <output>{Math.round(state.volume * 100)}%</output></span>
        <input type="range" min={0} max={100} step={1} aria-label="音乐音量" value={Math.round(state.volume * 100)}
          onChange={event => gameMusicPlayer.setVolume(Number(event.target.value) / 100)} /></label>
      <div className={styles.credit}><span>配乐：Kevin MacLeod · 已调整音量与首尾淡入淡出</span>
        <div><a href={state.track.source} target="_blank" rel="noreferrer">曲目来源</a>
          <a href={state.track.license} target="_blank" rel="noreferrer">CC BY 4.0</a></div></div>
    </div>
  </ResponsiveDialog>;
}
