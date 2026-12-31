import type { GameUIID, GameSemanticTheme } from "./types";

// Values come from each game's existing theme, never from the homepage promo palette.
export const originalGameThemes = {
 cascadia: { background: '#142e25', text: '#f0ebd8', muted: '#b6c3ae', accent: '#d8bb7e', panel: '#223f32', line: '#a2b28a55' },
 hunao:{background:"#f7f6ef",text:"#25332d",muted:"#626e5d",accent:"#596c2a",panel:"#fffef8",line:"#c6cabc"},
 goldminer:{background:"#080705",text:"#fff3c0",muted:"#c0ae78",accent:"#ffe333",panel:"#211b0d",line:"#665320"},
  "acquire": {
    "background": "#0c1923",
    "text": "#e9e8df",
    "muted": "#91a7b3",
    "accent": "#e6bc7d",
    "panel": "#142631",
    "line": "#30434e"
  },
  "azul": {
    "background": "#102e5b",
    "text": "#fff3dc",
    "muted": "#b7c9df",
    "accent": "#edc585",
    "panel": "#183b69",
    "line": "#ffffff24"
  },
  "cantstop": {
    "background": "#f7f5ef",
    "text": "#293833",
    "muted": "#7c8377",
    "accent": "#b95532",
    "panel": "#fffef9",
    "line": "#dfe2d5"
  },
  "carcassonne": {
    "background": "#f7f5ee",
    "text": "#2f4238",
    "muted": "#66735f",
    "accent": "#365442",
    "panel": "#fffef8",
    "line": "#e2e2d4"
  },
  "catan": {
    "background": "#163335",
    "text": "#eedcba",
    "muted": "#b3b9a4",
    "accent": "#d9b47a",
    "panel": "#293a32",
    "line": "#c7b28b35"
  },
  "davinci": {
    "background": "#111312",
    "text": "#f1eee5",
    "muted": "#a7afa8",
    "accent": "#d1aa67",
    "panel": "#1a1d1b",
    "line": "#3e4540"
  },
  "forsale": {
    "background": "#f7f4ec",
    "text": "#293e35",
    "muted": "#778272",
    "accent": "#bd603e",
    "panel": "#fffdf7",
    "line": "#d9ddce"
  },
  "fugitive": {
    "background": "#101713",
    "text": "#e7e9df",
    "muted": "#96a497",
    "accent": "#e2915d",
    "panel": "#182a21",
    "line": "#3c513b"
  },
  "hex": {
    "background": "#f5f1e9",
    "text": "#332f2d",
    "muted": "#81766e",
    "accent": "#794453",
    "panel": "#fffdf8",
    "line": "#e1d8cb"
  },
  "hive": {
    "background": "#f5f1e9",
    "text": "#332f2d",
    "muted": "#81766e",
    "accent": "#66734f",
    "panel": "#fffdf8",
    "line": "#e1d8cb"
  },
  "loveletter": {
    "background": "#f7f4ed",
    "text": "#433c36",
    "muted": "#827b6e",
    "accent": "#793b48",
    "panel": "#fcfaf5",
    "line": "#e3dccf"
  },
  "onitama": {
    "background": "#f5f1e9",
    "text": "#332f2d",
    "muted": "#81766e",
    "accent": "#794453",
    "panel": "#fffdf8",
    "line": "#e1d8cb"
  },
  "othello": {
    "background": "#f5f1e9",
    "text": "#332f2d",
    "muted": "#81766e",
    "accent": "#794453",
    "panel": "#fffdf8",
    "line": "#e1d8cb"
  },
  "quoridor": {
    "background": "#f5f1e9",
    "text": "#332f2d",
    "muted": "#81766e",
    "accent": "#794453",
    "panel": "#fffdf8",
    "line": "#e1d8cb"
  },
  "sevenwonders": {
    "background": "#101f26",
    "text": "#f0e7d2",
    "muted": "#b5beb5",
    "accent": "#dfc184",
    "panel": "#20343b",
    "line": "#c7a66d40"
  },
  "sixnimmt": {
    "background": "#f7f5ef",
    "text": "#293833",
    "muted": "#7c8377",
    "accent": "#b95532",
    "panel": "#fffef9",
    "line": "#dfe2d5"
  },
  "splendor": {
    "background": "#f6f3ed",
    "text": "#342f2d",
    "muted": "#837970",
    "accent": "#713a47",
    "panel": "#fffdf8",
    "line": "#e5ded3"
  },
  "tickettoride": {
    "background": "#102d30",
    "text": "#f3e8cd",
    "muted": "#b9c4ad",
    "accent": "#d8b46b",
    "panel": "#173c3d",
    "line": "#c7b28b35"
  },
  // War Chest uses its current mobile public palette on both platforms.
  "warchest": {
    "background": "#0b1820",
    "text": "#ece8dc",
    "muted": "#8fa6ad",
    "accent": "#d0b979",
    "panel": "#132831",
    "line": "#304650"
  },
  // User-selected prototype B: light cards (2026-12-26).
  "yahtzee": {
    "background": "#fffaf2",
    "text": "#514299",
    "muted": "#6f628a",
    "accent": "#7660ca",
    "panel": "#fffdf9",
    "line": "#e7deec"
  },
  "yinsh": {
    "background": "#f5f1e9",
    "text": "#332f2d",
    "muted": "#81766e",
    "accent": "#794453",
    "panel": "#fffdf8",
    "line": "#e1d8cb"
  }
} satisfies Record<GameUIID, GameSemanticTheme>;
