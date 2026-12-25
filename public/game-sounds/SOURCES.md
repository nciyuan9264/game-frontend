# Shared Game Sound Effects

The game frontend uses this small set of short MP3 effects across all games.

## Active Files

| Project file       | Runtime URL                        | Intended event                      |
| ------------------ | ---------------------------------- | ----------------------------------- |
| `ui-click.mp3`     | `/game-sounds/ui-click.mp3`     | Click on non-interactive game areas |
| `button-click.mp3` | `/game-sounds/button-click.mp3` | Generic button/link activation      |
| `tab-click.mp3`    | `/game-sounds/tab-click.mp3`    | Tab or segmented-control switching  |
| `tile-select.mp3`  | `/game-sounds/tile-select.mp3`  | Select or preview a board item      |
| `tile-place.mp3`   | `/game-sounds/tile-place.mp3`   | Confirm a board action              |
| `create-company.mp3` | `/game-sounds/create-company.mp3` | Confirm a major game action      |
| `stock-buy.mp3`    | `/game-sounds/stock-buy.mp3`    | Confirm a resource action           |

## Playback Notes

- MP3 is used for broader browser compatibility.
- Runtime sound effects are peak-normalized to a similar max volume.
- Keep future sound additions explicit rather than expanding this into an implicit catch-all audio pack.
- Source/license metadata for `ui-click.mp3` is recorded below; metadata for the other effects is not recorded yet.

## `ui-click.mp3` Source

- Game: 金铲铲之战 (Golden Spatula), Android version `1.15.36`.
- Package source: [official download configuration](https://img.itop.qq.com/js/1109811436.js); the same-version [Xiaomi app store package](https://app.mi.com/details?id=com.tencent.jkchess) supplied the downloaded resources, verified against the official ZIP directory's CRC values.
- Bank: `assets/Audio/Base/Android/UI.bnk`; media ID: `313093665`.
- Event: `Play_UI_Common_Click`, matched to Wwise event ID `4248698513` and its media reference. The user confirmed this as the desired blank-area click sound.
- Processing: Wwise Vorbis → OGG → WAV → mono 44.1 kHz MP3. The decoded MP3 peak is matched to the previous asset at `-5.0 dBFS`; the existing `GameAudio` playback volume remains `0.3`.
- License metadata: no separate asset license is included in the extracted game resource package.
