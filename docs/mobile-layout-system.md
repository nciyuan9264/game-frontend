# Mobile Layout System

For new or changed game UI, read [Game UI Contract](game-ui-contract.md),
[Component Reuse Contract](game-ui-components.md), and the
[Implementation Checklist](game-ui-checklist.md) first. This document retains
the mobile geometry reference. The new contract defines the target architecture;
legacy pages still require the migrations recorded in the component checklist.

This contract applies to game pages at `max-width: 767px`. It standardizes
geometry while every game keeps its colors, type, artwork, and copy.

Executable rules and the production publishing gate are documented in
[Gamebus UI baseline](game-ui-baseline.md) and configured in
[game-ui-baseline.json](game-ui-baseline.json).

## Layout

- The app shell owns `block-size: 100dvh`.
- Shell rows are header, `minmax(0, 1fr)` content, and navigation.
- Page roots use `width: 100%`, `min-width: 0`, and `min-height: 0`.
- Main layout must not rely on fixed positioning or compensating padding.
- Flex and grid children that own scrolling must use `min-height: 0`.

## Tokens

| Token | Default | Purpose |
| --- | ---: | --- |
| `--game-mobile-page-gutter` | `14px` | Page inline inset |
| `--game-mobile-section-gap` | `14px` | Gap between peer surfaces |
| `--game-mobile-surface-padding` | `18px` | Equal surface inset |
| `--game-mobile-surface-radius` | `8px` | Panels and cards |
| `--game-mobile-control-radius` | `6px` | Controls and callouts |
| `--game-mobile-control-min-height` | `40px` | Touch controls |
| `--game-mobile-list-row-min-height` | `64px` | List row minimum |

Hero basis tokens use `dvh` and have Tall, Regular, and Compact viewport
variants in `src/styles/game-mobile-layout.css`.

## Scroll ownership

Each page has one vertical scroll owner:

- Lobby: page root.
- Rankings: page root; ranking rows stay in normal flow.
- Guide: chapter copy; the authority hint and actions stay outside the scroll
  region.
- Profile: page root; history rows stay in normal flow and expand naturally.
- Waiting room: middle room content.
- Replay and final result: page root, only when needed.
- Card and unit libraries: page root.
- Live play: neither body nor the game page scrolls vertically. Explicitly named
  card, activity, trading, scoring, or board modules may own internal scrolling.

The document, shell, and an inner list must never scroll vertically together.
Parallel live-game modules may scroll independently; each ancestor chain has
only one scroll owner. Horizontal-only modules hide their scrollbar while
retaining discoverable touch and keyboard browsing.

## Height adaptation

- Tall: at least `761px`.
- Regular: `641px` through `760px`.
- Compact: at most `640px`.

Compact layouts reduce decorative media, padding, and secondary facts before
changing readable copy or touch targets. Guide pages must keep the current
chapter, authority hint, and primary action visible without vertical scrolling.
Lobby heroes never shrink below `220px`; short screens scroll the lobby page
instead of compressing or hiding hero copy and actions.

Live games must document a height budget and essential, secondary, and
decorative information. At short heights, remove redundant copy and decoration,
then fold secondary details into fixed capability panels. Keep the current task,
usable board interaction, and primary actions accessible. Do not shrink the
whole page or add page scrolling to hide a failed layout. A game that cannot
meet its minimum mobile interaction budget must explicitly declare mobile play
unsupported and offer a desktop path.

## Component rules

- Peer surfaces use the page gutter as their vertical gap.
- Surface padding is equal on all four sides.
- Profile identity/history and ranking intro/list are unframed page sections
  separated by one horizontal rule; only individual list rows use internal
  dividers.
- Ranking and profile summary sections scroll away first. When the section
  divider reaches the top of the page scrollport, it stays pinned together with
  the ranking tabs/table heading or history heading while list rows continue
  underneath.
- Ranking and history empty states are unframed list content. They use one
  compact circular icon with centered primary/secondary copy and never restore
  a panel or card around the message.
- Lobby resource failures replace the room list with one themed error state.
  Keep the game-specific hero, colors, and browser eyebrow; hide raw transport
  errors and provide one retry action without rendering the empty-room state.
- Full ranking errors follow the same unframed state layout with a danger icon,
  centered message, and compact retry action.
- Sticky list headings use the page's own theme background only; they must not
  introduce a raised or panel-colored strip.
- Profile identity places the eyebrow, name, and email on the left with a
  prominent editable avatar on the right; player ID metadata stays hidden.
- Profile stats use whitespace only: no top rule and no column dividers.
- The avatar is the profile-edit link. Logout is hidden for normal players and
  appears after history content only when the profile has the `admin` role.
- History ends with the last record; do not render load-more controls or
  end-of-list status copy.
- Rows use `min-height`, never a fixed content height.
- Dividers exist only between rows.
- Tabs use a short per-item background pulse on press and may transition color
  or border; the tab element itself never moves or scales.
- Columns use `minmax(0, 1fr)`.
- Guide actions remain pinned inside the copy panel. Long chapter copy scrolls
  above the always-visible authority hint and actions.
- Media uses fluid dimensions, `object-fit`, or `aspect-ratio`.
- The lobby hero has exactly two shared actions: create room and share game.
- The room-code join card has no default paragraph repeating its placeholder.
- Loading uses the game's own mark and semantic theme text colors. Contrast is
  checked against the actual background, including local paper surfaces.
- New primary touch actions target at least 44px. Existing compact 34px topbar
  visuals require a shared click-area migration, not per-game size overrides.
- Lobby room cards use the Acquire hierarchy: room number, status, owner
  identity, visibility, capacity, and action. Do not render an owner label.
- Keep the progress bar when the room API exposes a bounded
  `progressCurrent/progressTotal` pair. Never derive an arbitrary total from an
  unbounded turn counter. Cards with `progressTotal <= 0` omit progress.
  Hex, Quoridor, and Onitama therefore never show a bar; DaVinci remains hidden
  until its backend provides a non-zero total.

## Development preview

Open `/__dev/game` in a development build. The `game` and `scene` query
parameters select a real game route backed by local API and WebSocket fixtures:

```text
/__dev/game?game=acquire&scene=lobby
/__dev/game?game=acquire&scene=result
/__dev/game?game=warchest&scene=room-ready
```

Available scenes are `lobby`, `rankings`, `guide`, `profile`, `room-empty`,
`room-ready`, and `room-ai`. Acquire also exposes `result`, rendered with its
real result component inside the real match shell. Add `controls=0` to hide the
game and scene selectors. The preview bootstrap is development-only and must
not appear in a production bundle.

`ui-play` now exists for every game in `gameCatalog`. It renders that game's
actual backend plugin initial player view inside its real match route. It is a
readonly layout fixture, not a simulated game; commands are rejected explicitly.
The shared contract regression uses it to check the public shell and match frame
at 320×568, 390×844, 1440×900 and 2560×1440. Interactive game-specific scenes
continue to test choices, confirmation and dialogs.

The current shared APIs, compatibility adapters and remaining PC page migration
are recorded in [game-ui-construction.md](game-ui-construction.md).

## 双端模板接入

游戏公共页统一使用 `GamePublicPages`，准备房使用 `GameRoomPage`，房间卡使用 `GameRoomCard`。旧 Mobile 名称保留兼容导入；共享 JSX 依据 767/768px 断点切换布局，移动几何继续使用本文件 token。PC 页不再自行复制 header/Hero/列表/席位/准备行动。

当前 API、权限/历史行为与验证范围见 [game-ui-stage2.md](game-ui-stage2.md)。
