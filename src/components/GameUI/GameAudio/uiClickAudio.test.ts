import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createUiClickPlayer } from './uiClickAudio';

const buffer = {} as AudioBuffer;
const sources: Array<{
  buffer: AudioBuffer | null;
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
}> = [];
const gain = { gain: { value: 0 }, connect: vi.fn() };
const context = {
  state: 'running',
  destination: {},
  createGain: vi.fn(() => gain),
  createBufferSource: vi.fn(() => {
    const source = { buffer: null, connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn() };
    sources.push(source);
    return source;
  }),
  decodeAudioData: vi.fn(),
  resume: vi.fn(),
};

beforeEach(() => {
  sources.length = 0;
  context.state = 'running';
  context.decodeAudioData.mockResolvedValue(buffer);
  context.resume.mockImplementation(() => {
    context.state = 'running';
    return Promise.resolve();
  });
  vi.stubGlobal('AudioContext', vi.fn(() => context));
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(2)) }));
});

afterEach(() => vi.unstubAllGlobals());

describe('UI click buffer playback', () => {
  it('can share one audio context across multiple game effects', async () => {
    const shared = () => context as unknown as AudioContext;
    const roll = createUiClickPlayer({ url: '/roll.wav', volume: 0.3 }, shared);
    const land = createUiClickPlayer({ url: '/land.wav', volume: 0.3 }, shared);
    await Promise.all([roll.preload(), land.preload()]);
    expect(AudioContext).not.toHaveBeenCalled();
    expect(context.createGain).toHaveBeenCalledTimes(2);
    expect(context.decodeAudioData).toHaveBeenCalledTimes(2);
    expect(roll.play()).toBe(true);
    expect(land.play()).toBe(true);
  });

  it('decodes once and starts each warmed click immediately at the existing volume', async () => {
    const player = createUiClickPlayer({ url: '/game-sounds/ui-click.wav', volume: 0.3 });
    await Promise.all([player.preload(), player.preload()]);
    expect(fetch).toHaveBeenCalledOnce();
    expect(context.decodeAudioData).toHaveBeenCalledOnce();
    expect(AudioContext).toHaveBeenCalledWith({ latencyHint: 'interactive' });
    expect(player.play()).toBe(true);
    expect(sources[0].buffer).toBe(buffer);
    expect(sources[0].start).toHaveBeenCalledOnce();
    expect(gain.gain.value).toBe(0.3);
    expect(player.play()).toBe(true);
    expect(sources).toHaveLength(2);
    expect(sources[0].stop).toHaveBeenCalledOnce();
    expect(sources[1].start).toHaveBeenCalledOnce();
  });

  it('never queues a click while decoding is pending', async () => {
    let finish!: (decoded: AudioBuffer) => void;
    context.decodeAudioData.mockImplementation(() => new Promise<AudioBuffer>(resolve => { finish = resolve; }));
    const player = createUiClickPlayer({ url: '/game-sounds/ui-click.wav', volume: 0.3 });
    const loading = player.preload();
    expect(player.play()).toBe(false);
    await vi.waitFor(() => expect(context.decodeAudioData).toHaveBeenCalledOnce());
    finish(buffer);
    await loading;
    expect(sources).toHaveLength(0);
    expect(player.play()).toBe(true);
    expect(sources).toHaveLength(1);
  });

  it('unlocks a suspended context without playing until the actual click', async () => {
    context.state = 'suspended';
    const player = createUiClickPlayer({ url: '/game-sounds/ui-click.wav', volume: 0.3 });
    await player.preload();
    expect(player.play()).toBe(false);
    player.unlock();
    expect(context.resume).toHaveBeenCalledOnce();
    expect(sources).toHaveLength(0);
    expect(player.play()).toBe(true);
  });

  it('allows the HTML audio fallback when predecoding fails', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('offline'));
    const player = createUiClickPlayer({ url: '/game-sounds/ui-click.wav', volume: 0.3 });
    await player.preload();
    expect(player.play()).toBe(false);
    expect(sources).toHaveLength(0);
  });
});
