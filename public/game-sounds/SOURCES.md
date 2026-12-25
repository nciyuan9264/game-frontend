# Shared Game Sound Effects

The game frontend uses this small set of short effects across all games.

## Active Files

| Project file       | Runtime URL                        | Intended event                      |
| ------------------ | ---------------------------------- | ----------------------------------- |
| `ui-click.wav`     | `/game-sounds/ui-click.wav`     | Click on non-interactive game areas |
| `button-click.mp3` | `/game-sounds/button-click.mp3` | Generic button/link activation      |
| `tab-click.mp3`    | `/game-sounds/tab-click.mp3`    | Tab or segmented-control switching  |
| `tile-select.mp3`  | `/game-sounds/tile-select.mp3`  | Select or preview a board item      |
| `tile-place.mp3`   | `/game-sounds/tile-place.mp3`   | Confirm a board action              |
| `create-company.mp3` | `/game-sounds/create-company.mp3` | Confirm a major game action      |
| `stock-buy.mp3`    | `/game-sounds/stock-buy.mp3`    | Confirm a resource action           |

## Playback Notes

- The UI click uses a predecoded PCM WAV buffer for immediate replay; the HTML audio fallback uses the same WAV. Other effects use MP3.
- Runtime sound effects are peak-normalized to a similar max volume.
- Keep future sound additions explicit rather than expanding this into an implicit catch-all audio pack.
- Source/license metadata for the UI click is recorded below; metadata for the other effects is not recorded yet.

## UI Click Source

- Game: 金铲铲之战 (Golden Spatula), Android version `1.15.36`.
- Package source: [official download configuration](https://img.itop.qq.com/js/1109811436.js); the same-version [Xiaomi app store package](https://app.mi.com/details?id=com.tencent.jkchess) supplied the downloaded resources, verified against the official ZIP directory's CRC values.
- Bank: `assets/Audio/Base/Android/UI.bnk`; media ID: `313093665`.
- Event: `Play_UI_Common_Click`, matched to Wwise event ID `4248698513` and its media reference. The user confirmed this as the desired blank-area click sound.
- Processing: Wwise Vorbis → OGG → mono 48 kHz PCM WAV. Remove the first 10.5 ms of silence while preserving the attack; the resulting clip is 97.5 ms long and reaches its -40 dB relative attack threshold within 1.625 ms. Match the peak to the previous asset at `-5.0 dBFS`; `GameAudio` playback volume remains `0.3`.
- License metadata: no separate asset license is included in the extracted game resource package.
