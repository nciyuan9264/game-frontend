# Azul layout contract

The current match layout follows the user's Inspire prototype
6b34ebfab5b5dc01a8560449: artwork first, fixed factory cards in three columns and three rows, the original online player rail, the center directly
below them, and a fixed action panel. Player changes replace the artwork in place.
They never open an opponent dialog. The previously approved removal of redundant
artwork/source titles and visible factory numbers remains in effect.

Public pages, preparation, results and replay retain their existing shared
templates. This change is limited to play, the factory/board adapters, online
motion reuse, and related development fixtures.

## Shared components and state

- GameMatchViewport and GameMatchTopbar own the window and typed actions.
- GameBoardActionLayout reserves 60px for the original single primary action in both mobile height tiers. GameMatchViewport owns the home-indicator inset.
- The original ActionButton remains the only primary control in the fixed shared action slot. Selection, cancellation, pending and waiting use the same single-button frame. The selected color and reset entry occupy a fixed 44px row beneath the artwork.
- ResponsiveDialog supplies the existing bottom source/color picker. Picking a factory opens the original bottom color picker. Rows remain directly selectable on the artwork.
- GameScrollRegion names azul-table and the independent
  azul-round-results review. The table does not scroll in the default viewport
  matrix; text enlargement or a keyboard-shortened viewport may browse its
  contents without moving the primary action. The page and body never scroll.
- Commands, legal moves, overflow, scores and histories remain authoritative.
  Manual artwork inspection pauses automatic following for the current turn.
  The next turn or confirmed move resumes following when enabled; ordinary
  syncs preserve inspection. The existing azul-auto-observe preference is retained.
  Readonly supplies and artwork retain their tile colors while write actions are
  disabled; the generic disabled opacity does not fade the observed table.

## Mobile height budget

The mobile topbar is 57px followed by the shared 14px/10px gap, players occupy the original 52px row (44px in Compact), and actions are 60px. Shared outer padding and section gaps follow GameMatchViewport. The 44px activity row stays beneath the artwork in all drafting states. These budgets exclude the device's safe inset.

| Tier | Root/action gaps | Artwork | Sources + center | Table gap | Minimum total |
| --- | --- | --- | --- | --- | --- |
| Tall, >=761px | shared 14px + 8px | 282px | 194px | 8px | 755px |
| Regular, 641-760px | shared 14px + 6px | 222px | 144px | 6px | 639px |
| Compact, <=640px | shared 10px + 6px | 174px | 114px | 3px | 535px |

Tall keeps 44px pattern rows, an approximately 28px tile ceiling and 44px source
cards. Regular uses 32px rows/source cards. Compact uses 24px secondary board and
source targets, a 20px artwork tile ceiling and a 36px floor. All tiers retain
five pattern rows, the complete wall, seven floor slots, all active factories,
the center, selected color/count, legal rows and confirmation. Font sizes do not
scale with the viewport. Compact interaction keeps the original artwork targets and 44px color-picker, reset and confirmation controls.

The allocated board container selects a denser domain budget when safe insets or
keyboard changes reduce its height. This is a viewport change, not a move/turn
change. Names, scores and round estimates stay in the original horizontally browsable player strip; source/artwork headings,
decorative copy and inline activity lists are omitted. Rules, settings and the
complete activity log have fixed topbar entries.

## Desktop bounds

The shared shell keeps its 1700px width and 1000px stage limits. Domain content
has a 960px limit. At >=1200px the artwork and supply sit beside one another,
with the shared action sidebar. Medium desktops stack artwork and supply inside
the board area. Existing 570px artwork bounds at medium widths remain.

## Online motion

PlayMotion/index, model, Effects and styles/motion.css reuse the original
implementation from origin/main, checked against the live frontend assets.
Flight easing, arcs, tile rotation, ceramic landing bounce, particles and scoring traces are preserved. Flights run at 0.7 of the original pace; round scoring and wall placement use 0.55 with 900ms virtual spacing between rows. Score numbers ease over about 1.2 seconds. Source geometry capture and anchor precedence adapt to the persistent table.

Every flight starts after an authoritative action. Before-frame factory tiles
stay visible until departure; confirmed target rows follow the original
selected/placing/landed stages. Unchosen colors move to the visible center,
overflow and the first-player token move to the floor, and round wall placement
uses the server's scored moves. Reduced motion, duplicate packets, initial sync,
resize and dialog interruption keep the original cleanup behavior.

## Verification

e2e/azul-stable-table.spec.ts uses the existing engine-generated observer/motion
packets. It covers source dialogs, cancel/reselect, pending, manual player changes,
own and opponent flights, repeated sync, round walls, reduced motion, 640/641 and
760/761 boundaries, and 34px safe insets.

Measure the same-page artwork, source and action DOMRects before/after selections,
player inspection and confirmed packets. Every x/y/width/height change must stay
within 1 CSS px. Default targets include 320x568, 360x800, 390x844, 1024x768 and
1440x900; production-route tests repeat the matrix without development bootstrap.

Existing observer, motion and round-flow checks now assert inline artwork instead of opponent dialogs. Public and read-only checks use the current shared component semantics.

## Current refinements

Factory cards keep their nine-slot dimensions and source positions as offers are depleted. Floor costs stay centered within each compact floor cell, including occupied cells. Eligibility and selection tint ceramic cells, with neutral row and floor surfaces. RoundReview reuses the previous avatar, score totals and expandable move-table presentation, with the viewed artwork supplied inline. Player tabs, source picking and the original single bottom action are retained. The topbar omits the waiting status text when there is no countdown.

Player changes slide the previous artwork left and new contents in from the
right over 600ms. The existing paper frame stays mounted, opaque and stationary.
The outgoing snapshot has no live selectors, accessible controls or flight
anchors, and temporary player changes during confirmation coalesce before paint.
AI playback waits 1s before marking the source,
holds that selection for 2s, then flies the tiles and holds the landed board for
1s before following the next player. Human placements use the same 1s landed
hold. Flights start after the target artwork finishes sliding into view, so
their anchors remain visible. The active player strip follows
the actor during this presentation; input waits for the preceding flight to end.
Consecutive confirmed actions play in order against their own public snapshots,
and the backend v3 six-second decision delay leaves time for this sequence.
Center tiles and the first-player token use the
public pre-action frame until landing.

Round review displays the server's shared 30s transition deadline. All seated
humans can confirm early; a partial confirmation never resets the timer. Only
the authoritative next-round packet advances the frontend. Artwork inspection
preserves expanded ledger cards. Reduced motion, reconnect and hidden pages
continue to show the authoritative state immediately.

Draft countdowns and controls wait for the preceding placement, its 1s hold and
the artwork slide to finish. Displayed time remains the server's actual remaining
time. A newly completed game plays its final take and wall scoring, holds the
finished artwork for 2s, then opens the existing final results page.

Floor cells use their content height with 7px padding on all four edges. Canvas
and SVG images are prepared once, geometry is cached between relevant changes,
and stable Tile props skip SVG rendering. Snapshot styling is limited and batched.
See [the performance measurements](../../../docs/azul-performance.md) for scope,
browser samples and regression coverage.
