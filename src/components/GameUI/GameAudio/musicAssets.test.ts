import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { gameMusicTracks } from './musicTracks';

interface MusicAsset {
  gameType: string; title: string; isrc: string; file: string; bytes: number; sha256: string;
  license: string; durationSeconds: number; sourceURL: string;
}
describe('published game music assets', () => {
  it('matches every configured recording to an intact, licensed versioned file', () => {
    const root = resolve('public/game-music');
    const manifest = JSON.parse(readFileSync(resolve(root, 'manifest.json'), 'utf8')) as MusicAsset[];
    expect(manifest).toHaveLength(gameMusicTracks.length);
    expect(new Set(manifest.map(asset => asset.sha256)).size).toBe(manifest.length);
    for (const track of gameMusicTracks) {
      const asset = manifest.find(item => item.gameType === track.gameType);
      expect(asset, track.gameType).toMatchObject({ title: track.title, isrc: track.isrc, license: track.license });
      expect(track.url).toBe('/game-music/' + asset!.file);
      expect(asset!.sourceURL).toMatch(/^https:\/\/incompetech\.com\/music\/royalty-free\/mp3-royaltyfree\//);
      const data = readFileSync(resolve(root, asset!.file));
      expect(data.length, track.gameType).toBe(asset!.bytes);
      expect(createHash('sha256').update(data).digest('hex'), track.gameType).toBe(asset!.sha256);
      expect(asset!.durationSeconds, track.gameType).toBeGreaterThan(100);
    }
  });
});
