import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { gameCatalog } from '@/features/home/model/gameCatalog';
import { GameMusicPlayer, MUSIC_OWNER_KEY, MUSIC_PREFERENCES_KEY } from './musicPlayer';
import { gameMusicForPath, gameMusicTracks } from './musicTracks';

class TestAudio extends EventTarget {
  src = ''; preload = ''; loop = false; volume = 1; currentTime = 0; paused = true;
  load = vi.fn();
  play = vi.fn(() => { this.paused = false; return Promise.resolve(); });
  pause = vi.fn(() => { this.paused = true; });
  removeAttribute = vi.fn((name: string) => { if (name === 'src') this.src = ''; });
}
const flush = async () => { await Promise.resolve(); await Promise.resolve(); };
const players: GameMusicPlayer[] = [];
const create = (initialPath = '/game/acquire') => {
  const audios: TestAudio[] = [];
  const player = new GameMusicPlayer({ initialPath, storage: localStorage, createContext: () => undefined,
    createAudio: () => { const audio = new TestAudio(); audios.push(audio); return audio as unknown as HTMLAudioElement; } });
  players.push(player);
  return { player, audios };
};
beforeEach(() => localStorage.clear());
afterEach(() => { players.splice(0).forEach(player => player.dispose()); vi.restoreAllMocks(); });

describe('game music', () => {
  it('provides different licensed instrumentals for every registered game', () => {
    expect(new Set(gameMusicTracks.map(track => track.isrc)).size).toBe(gameMusicTracks.length);
    for (const game of gameCatalog) {
      const track = gameMusicForPath(game.route);
      expect(track?.gameType).toBe(game.key);
      expect(track?.license).toBe('https://creativecommons.org/licenses/by/4.0/');
      expect(track?.instruments).not.toMatch(/choir|voice|vocal|singer/i);
      expect(track?.mood).not.toMatch(/dark|somber|eerie|aggressive|intense/i);
      expect(track?.url).toMatch(/^\/game-music\/.+\.mp3$/);
    }
    expect(gameMusicForPath('/game/acquire-fake')).toBeUndefined();
    expect(gameMusicForPath('/admin/games')).toBeUndefined();
  });
  it('waits for interaction and keeps the same stream across game pages', async () => {
    const { player, audios } = create();
    player.mount();
    expect(audios).toHaveLength(0);
    player.requestPlay(); await flush();
    expect(player.getSnapshot().playback).toBe('playing');
    expect(audios[0].loop).toBe(true);
    audios[0].currentTime = 42;
    player.setPath('/game/acquire/guide');
    player.setPath('/game/acquire/match');
    expect(audios).toHaveLength(1);
    expect(audios[0].currentTime).toBe(42);
    expect(audios[0].play).toHaveBeenCalledTimes(1);
  });
  it('changes track on a different game and stops outside game routes', async () => {
    const { player, audios } = create();
    player.requestPlay(); await flush();
    player.setPath('/game/azul'); await flush();
    expect(audios).toHaveLength(2);
    expect(audios[0].paused).toBe(true);
    expect(audios[1].src).toContain('azul');
    player.setPath('/');
    expect(audios[1].paused).toBe(true);
    expect(player.getSnapshot().track).toBeUndefined();
    expect(localStorage.getItem(MUSIC_OWNER_KEY)).toBeNull();
  });
  it('persists mute and bounded volume without changing sound effects', async () => {
    const { player, audios } = create();
    player.requestPlay(); await flush();
    player.setVolume(0.4);
    expect(audios[0].volume).toBe(0.4);
    player.setEnabled(false);
    expect(audios[0].paused).toBe(true);
    const next = create().player;
    expect(next.getSnapshot()).toMatchObject({ enabled: false, volume: 0.4 });
    next.requestPlay();
    expect(next.getSnapshot().playback).not.toBe('playing');
    player.setVolume(Infinity);
    expect(player.getSnapshot().volume).toBe(0.25);
    player.setVolume(2);
    expect(player.getSnapshot().volume).toBe(1);
  });
  it('handles blocked autoplay and retries on the next interaction', async () => {
    const audios: TestAudio[] = [];
    const createAudio = vi.fn(() => {
      const audio = new TestAudio();
      audio.play.mockRejectedValueOnce(Object.assign(new Error('blocked'), { name: 'NotAllowedError' }));
      audios.push(audio); return audio as unknown as HTMLAudioElement;
    });
    const blocked = new GameMusicPlayer({ initialPath: '/game/acquire', storage: localStorage, createContext: () => undefined, createAudio });
    players.push(blocked);
    blocked.requestPlay(); await flush();
    expect(blocked.getSnapshot()).toMatchObject({ enabled: true, playback: 'waiting' });
    blocked.requestPlay(); await flush();
    expect(blocked.getSnapshot().playback).toBe('playing');
    expect(createAudio).toHaveBeenCalledTimes(1);
  });
  it('ignores a late play completion after mute and during a newer resume', async () => {
    const { player, audios } = create();
    player.requestPlay(); await flush();
    player.setEnabled(false);
    let resolve!: () => void;
    audios[0].play.mockImplementationOnce(() => new Promise<void>(done => { resolve = done; }));
    player.setEnabled(true);
    player.setEnabled(false);
    resolve(); await flush();
    expect(player.getSnapshot().playback).toBe('paused');
    expect(audios[0].paused).toBe(true);
    audios[0].play.mockImplementationOnce(() => new Promise<void>(done => { resolve = done; }));
    player.setEnabled(true);
    player.setVisible(false);
    player.setVisible(true); await flush();
    expect(player.getSnapshot().playback).toBe('playing');
    const pauses = audios[0].pause.mock.calls.length;
    resolve(); await flush();
    expect(audios[0].pause).toHaveBeenCalledTimes(pauses);
  });
  it('pauses in the background and resumes the same position', async () => {
    const { player, audios } = create();
    player.requestPlay(); await flush(); audios[0].currentTime = 23;
    player.setVisible(false);
    expect(audios[0].paused).toBe(true);
    player.setVisible(true); await flush();
    expect(audios).toHaveLength(1);
    expect(audios[0].currentTime).toBe(23);
    expect(player.getSnapshot().playback).toBe('playing');
  });
  it('gives playback to the most recently activated tab', async () => {
    const first = create(), second = create('/game/azul');
    first.player.mount(); second.player.mount();
    first.player.requestPlay(); await flush();
    second.player.requestPlay(); await flush();
    window.dispatchEvent(new StorageEvent('storage', { key: MUSIC_OWNER_KEY, newValue: localStorage.getItem(MUSIC_OWNER_KEY) }));
    await flush();
    expect(first.audios[0].paused).toBe(true);
    expect(first.player.getSnapshot().otherTab).toBe(true);
    expect(second.player.getSnapshot().playback).toBe('playing');
  });
  it('recovers safely from invalid preferences and asset errors', async () => {
    localStorage.setItem(MUSIC_PREFERENCES_KEY, 'broken');
    const { player, audios } = create();
    expect(player.getSnapshot()).toMatchObject({ enabled: true, volume: 0.25 });
    player.requestPlay(); await flush();
    audios[0].dispatchEvent(new Event('error'));
    expect(player.getSnapshot().playback).toBe('error');
    expect(audios[0].paused).toBe(true);
    expect(localStorage.getItem(MUSIC_OWNER_KEY)).toBeNull();
    player.requestPlay(); await flush();
    expect(player.getSnapshot().playback).toBe('playing');
  });
});
