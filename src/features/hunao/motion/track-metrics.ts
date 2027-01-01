/** Mobile cell size depends on the viewport width, never the current decision. */
export function mobileTrackMetrics(width: number, viewportHeight: number, legend: boolean) {
  const folded = viewportHeight <= 760, padding = folded ? 2 : 8, gap = folded ? 4 : 8;
  const cell = Math.max(24, Math.min(42, (width - padding * 2 - 2 - 10 - gap * 5) / 6));
  const gridWidth = cell * 6 + gap * 5 + 10;
  const gridHeight = cell * (folded ? 5 : 6) + (folded ? 44 : 0) + gap * 5 + 10;
  const minimumHeight = gridHeight + padding * 2 + 2 + (folded ? 0 : 50 + 24 + 4) + (legend ? 48 : 0);
  return { folded, padding, gap, cell, gridWidth, gridHeight, minimumHeight };
}
