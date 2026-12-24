# Azul layout contract

Public pages and preparation rooms use the existing gamebus mobile components
and `docs/mobile-layout-system.md`: 14px page inset and peer spacing, 18px surface
padding (14px on compact screens), 57px header and 66px navigation. Their title
scale, line height, hero geometry, fact strip and buttons are checked against
the real Acquire routes rather than inferred from the prototype.

The live table follows Acquire's 8px page inset and 42px primary action. The
shared mobile topbar owns its 34px right-hand controls. At the source step, the
page shows tile supplies; selecting a colour focuses the player's board and
leaves confirmation in a normal-flow bottom row. Round scoring and final review
omit empty factory displays. The table has a single vertical scroll owner.

Factory cells have a square aspect ratio, so horizontal and vertical centre
spacing remain equal. Their 2x2 tile group occupies 58% of the circular display;
the test measures every tile corner against the circle radius to enforce at
least 4px of clearance. Selection badges stay inside the tiles.

Board rows keep 40px touch targets. Short-screen variants reduce decorative
metadata and internal spacing, and make the player strip compact, while keeping
all five rows, the wall, floor and primary action accessible. Four-player
geometry is checked at 390x844, 360x800 and 320x568.

Use `e2e/azul-responsive.spec.ts` for parity and geometry checks. Development
scenes `play`, `play-four`, `round` and `result` render the real UI against
development-only snapshots; they do not install a production client engine.

The desktop lobby also follows Acquire: a 252px hero with a 34px title, two
room-card columns, a 302px side column (250px at medium desktop widths), and
15px gaps between room cards. The shell retains its 1700px outer boundary.
