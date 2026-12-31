import React from 'react';
const forms: Record<string, React.ReactNode> = {
    cascadia: <><path d="m12 2 9 5v10l-9 5-9-5V7l9-5Z"/><path d="m12 6-4 6h2l-4 5h12l-4-5h2l-4-6ZM12 17v3"/></>,
 hunao:<><path d="M5 22V3m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0"/><path d="M3 22h4"/></>,
    carcassonne: <><path d="M4 20V9h4V5h3v4h2V5h3v4h4v11H4Z"/><path d="M10 20v-5a2 2 0 0 1 4 0v5M4 12h4m8 0h4M5 5V3m14 2V3"/></>,
    catan: <><path d="m12 2 8.6 5v10L12 22l-8.6-5V7L12 2Z"/><path d="m7 13 5-4 5 4M9 12v6h6v-6M12 2v4M3.4 17l3.5-2M20.6 17l-3.5-2"/></>,
    azul: <><rect x="3" y="3" width="18" height="18" rx="2"/><path d="m12 5 2.3 4.7L19 12l-4.7 2.3L12 19l-2.3-4.7L5 12l4.7-2.3L12 5Z"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/></>,
    splendor: <><path d="m3 8 4-5h10l4 5-9 13L3 8Z"/><path d="M3 8h18M7 3l2 5 3 13 3-13 2-5M9 8l3-5 3 5"/></>,
    sevenwonders: <><path d="M2 8 12 2l10 6H2ZM4 21h16M3 18h18M6 9v9m6-9v9m6-9v9M5 11h2m4 0h2m4 0h2"/></>,
    yahtzee: <><rect x="3" y="7" width="13" height="13" rx="2"/><path d="M9 7V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-4"/><path d="M6.5 10.5h.1m6 0h.1m-3 3h.1m-3 3h.1m6 0h.1M17 6h.1m1 5h.1" strokeWidth="2.8"/></>,
    tickettoride: <><rect x="5" y="3" width="14" height="15" rx="4"/><path d="M5 10h14M12 3v7M8 18l-3 4m11-4 3 4M8 21h8"/><circle cx="8.5" cy="14" r="1" fill="currentColor"/><circle cx="15.5" cy="14" r="1" fill="currentColor"/></>,
    fugitive: <><path d="M4 20h5l3-5-3-4 4-5 3 4h4M9 11l-3 3H3m9 1 4 5h5M13 6l3-1"/><circle cx="17" cy="3.5" r="1.8"/><path d="M2 6h5M2 9h3"/></>,
    acquire: <><path d="M3 21V10h6v11m0-14V3h6v18m0-13h6v13M1 21h22M5 13h2m-2 3h2m4-10h2m-2 3h2m-2 3h2m4-1h2m-2 3h2"/></>,
    davinci: <><rect x="3" y="4" width="7" height="16" rx="1.5"/><rect x="14" y="4" width="7" height="16" rx="1.5"/><path d="M5 8h3M6.5 8v8M16 10a2 2 0 0 1 3 0c0 2-2 1-2 3m0 3h.1"/></>,
    yinsh: <><ellipse cx="8" cy="9" rx="6" ry="5"/><ellipse cx="16" cy="16" rx="6" ry="5"/><ellipse cx="8" cy="9" rx="2.5" ry="2"/><ellipse cx="16" cy="16" rx="2.5" ry="2"/></>,
    othello: <><circle cx="9" cy="9" r="6" fill="currentColor" stroke="none"/><circle cx="16" cy="16" r="6"/><path d="M16 12v8M12 16h8" opacity=".4"/></>,
    hex: <><path d="m8 2 5 3v6l-5 3-5-3V5l5-3Zm9 8 5 3v6l-5 3-5-3v-6l5-3Z"/><path d="m8 7 9 9M8 5v4m7 7h4"/></>,
    quoridor: <><path d="M3 3v18h18M8 3v8h9M13 3h8v13h-8v5M8 16v5"/><circle cx="7" cy="6" r="1" fill="currentColor"/><path d="M17 7h1"/></>,
    onitama: <><path d="M2 4q10 4 20 0M3 8h18M7 6l-1 15M17 6l1 15M6 12h12M5 21h3m8 0h3"/></>,
    hive: <><path d="m12 2 9 5v10l-9 5-9-5V7l9-5Z"/><ellipse cx="12" cy="13" rx="3" ry="5"/><path d="M9 11h6m-6 4h6M10 9 8 6m6 3 2-3M9 11c-6-4-5 6 0 3m6-3c6-4 5 6 0 3"/></>,
    warchest: <><path d="m12 2 9 4v7c0 5-9 9-9 9S3 18 3 13V6l9-4Z"/><path d="m8 7 8 10m0-10L8 17m-2-2 4 4m4-4 4 4"/></>,
    forsale: <><path d="m2 11 10-8 10 8M5 9v12h14V9M10 21v-7h5v7M15 4V2h4v5"/><path d="M7 11h2"/></>,
    loveletter: <><path d="M3 5h18v15H3V5Zm0 0 9 8 9-8M3 20l6-7m6 0 6 7"/><path d="M12 11c-3-3-5 1 0 4 5-3 3-7 0-4Z" fill="currentColor"/></>,
    sixnimmt: <><path d="M7 8C2 8 2 4 3 2m14 6c5 0 5-4 4-6M7 8h10l2 8-3 5H8l-3-5 2-8Z"/><path d="M9 12h.1m6 0h.1M9 17h6" strokeWidth="2.5"/></>,
    cantstop: <><path d="m2 21 8-15 4 7 3-5 5 13H2ZM10 6V2h7l-3 3h-4M7 12l3 2 2-3"/></>,
};
export function GameGlyph({ id, size = 24 }: {
    id: string;
    size?: number;
}) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{forms[id]}</svg>;
}
export function BrandMark() { return <svg viewBox="0 0 32 32" width="32" height="32" fill="none" aria-hidden="true"><rect x="3" y="3" width="26" height="26" rx="7" transform="rotate(-8 16 16)" fill="currentColor"/><g fill="#191b17"><circle cx="11" cy="11" r="2"/><circle cx="21" cy="10" r="2"/><circle cx="16" cy="16" r="2"/><circle cx="11" cy="22" r="2"/><circle cx="21" cy="21" r="2"/></g></svg>; }
