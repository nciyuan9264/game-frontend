import { CITIES, ROUTES, type Ticket } from './catalog';
// Read-only planning uses public ownership; the server decides legal payments.
export function planTicket(claims: Record<string,number>, player: number, ticket: Ticket, playerCount = 5) {
 const distance: Record<string,number> = Object.fromEntries(CITIES.map(c => [c.id, Infinity]));
 const previous: Record<string,{ city: string; route: string }> = {}; const unseen = new Set(CITIES.map(c => c.id)); distance[ticket.a] = 0;
 while (unseen.size) { const at = [...unseen].sort((a,b) => distance[a]-distance[b])[0]; if (!Number.isFinite(distance[at]) || at === ticket.b) break; unseen.delete(at);
  for (const r of ROUTES) { const next = r.a === at ? r.b : r.b === at ? r.a : ''; if (!unseen.has(next) || claims[r.id] !== undefined && claims[r.id] !== player) continue;
   const paired = r.pair && ROUTES.some(p => p.id !== r.id && p.pair === r.pair && claims[p.id] !== undefined && (claims[p.id] === player || playerCount < 4)); if (paired && claims[r.id] === undefined) continue;
   const value = distance[at] + (claims[r.id] === player ? 0 : r.len); if (value < distance[next]) { distance[next] = value; previous[next] = {city:at,route:r.id}; }
  }
 }
 const ids: string[] = []; let at = ticket.b; while (previous[at]) { ids.unshift(previous[at].route); at = previous[at].city; }
 return {ids: at === ticket.a ? ids : [], remaining:distance[ticket.b]};
}
