import type { Day, Entry } from './types'

type RDay = Omit<Day, 'date'>
const eu = (e: Entry) => e.u ?? e.t ?? 0
// Einträge eines Tages einzeln zusammenführen: neuere Version gewinnt, Löschungen gelten, wenn sie neuer sind.
export function mergeDay(a: RDay, b: RDay): RDay {
  const del: Record<string, number> = { ...(a.del ?? {}) }
  for (const [id, t] of Object.entries(b.del ?? {})) del[id] = Math.max(del[id] ?? 0, t)
  const by = new Map<string, Entry>()
  for (const e of [...a.entries, ...b.entries]) { const o = by.get(e.id); if (!o || eu(e) > eu(o)) by.set(e.id, e) }
  const entries = [...by.values()].filter(e => !(del[e.id] >= eu(e))).sort((x, y) => x.t - y.t)
  return { entries, del, u: Math.max(a.u ?? 0, b.u ?? 0) }
}

