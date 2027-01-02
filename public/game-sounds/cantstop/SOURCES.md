# Can’t Stop sound effects

Can’t Stop reuses the existing Yahtzee roll A/B, dice landing, hold, confirmation,
strong confirmation and victory files. Their Kenney CC0 provenance and licenses
remain in [the Yahtzee directory](../yahtzee/SOURCES.md); no copies are installed.

`advance.wav` and `bust.wav` are original synthesized cues created for this
project, with no recordings or third-party samples. Both are stereo 48 kHz,
16-bit PCM WAV normalized to -5 dBFS and played at gain 0.3.

- Advance: two short ascending wooden plucks, 460/610 Hz at 0/95 ms; 240 ms total.
- Bust: three muted descending plucks, 330/220/146.83 Hz at 0/140/280 ms; 460 ms total.

Each pluck combines a sine fundamental and a 0.23-amplitude partial at 2.01 times
the fundamental, a 4 ms attack, exponential decay `exp(-22 * time)` and a 12 ms
release. Note lengths are 130/140 ms for advance and 200/230/180 ms for bust.
