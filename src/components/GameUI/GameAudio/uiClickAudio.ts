interface UiClickDefinition {
  url: string;
  volume: number;
}

export function createUiClickPlayer(definition: UiClickDefinition) {
  let context: AudioContext | undefined;
  let gain: GainNode | undefined;
  let buffer: AudioBuffer | undefined;
  let loading: Promise<void> | undefined;
  let activeSource: AudioBufferSourceNode | undefined;

  const preload = (): Promise<void> => {
    if (loading) return loading;
    if (typeof window === 'undefined') return Promise.resolve();
    const AudioContextClass = window.AudioContext
      || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return Promise.resolve();
    try {
      context = new AudioContextClass({ latencyHint: 'interactive' });
      gain = context.createGain();
      gain.gain.value = definition.volume;
      gain.connect(context.destination);
      const decoder = context;
      loading = fetch(definition.url)
        .then(response => {
          if (!response.ok) throw new Error('Click sound unavailable');
          return response.arrayBuffer();
        })
        .then(data => decoder.decodeAudioData(data))
        .then(decoded => { buffer = decoded; })
        .catch(() => undefined);
    } catch {
      // The preloaded HTML audio element remains available as a fallback.
      loading = Promise.resolve();
    }
    return loading;
  };

  const unlock = () => {
    if (context?.state === 'suspended') {
      void context.resume().catch(() => undefined);
    }
  };

  const play = (): boolean => {
    if (!context || context.state !== 'running' || !buffer || !gain) return false;
    try {
      activeSource?.stop();
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(gain);
      source.onended = () => {
        source.disconnect();
        if (activeSource === source) activeSource = undefined;
      };
      activeSource = source;
      source.start();
      return true;
    } catch {
      return false;
    }
  };

  return { preload, unlock, play };
}
