import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Day, Food, Settings } from './types'
import { mergeDay } from './merge'

interface Schema extends DBSchema {
  days: { key: string; value: Day }
  foods: { key: string; value: Food; indexes: { barcode: string } }
  kv: { key: string; value: unknown }
}

let dbp: Promise<IDBPDatabase<Schema>> | null = null
export function db() {
  if (!dbp) dbp = openDB<Schema>('ernaehrung', 1, {
    upgrade(d) {
      d.createObjectStore('days', { keyPath: 'date' })
      const f = d.createObjectStore('foods', { keyPath: 'id' })
      f.createIndex('barcode', 'barcode')
      d.createObjectStore('kv')
    },
  })
  return dbp
}

export const DEFAULT_SETTINGS: Settings = {
  goals: { k: 2200, p: 140, c: 240, f: 70 },
  prof: { sex: 'm', age: 30, h: 180, w: 80, bf: 0, act: 1.55, goalPct: 0, mac: 'bal', ppk: 0 },
  setTouched: false,
}

export async function loadAll() {
  const d = await db()
  const [days, foods, settings] = await Promise.all([d.getAll('days'), d.getAll('foods'), d.get('kv', 'settings')])
  const map: Record<string, Day['entries']> = {}
  for (const x of days) if (x.entries.length) map[x.date] = x.entries
  const s = (settings as Settings | undefined) ?? DEFAULT_SETTINGS
  return { days: map, foods: foods.filter(f => !f.deleted), settings: { ...DEFAULT_SETTINGS, ...s, prof: { ...DEFAULT_SETTINGS.prof, ...s.prof } } }
}

// Gelöschtes bleibt als leerer Eintrag mit Zeitstempel stehen, damit der Sync das Löschen weitergibt.
export async function saveDay(date: string, entries: Day['entries']) {
  const d = await db(), now = Date.now()
  const tx = d.transaction('days', 'readwrite')
  const prev = await tx.store.get(date)
  const old = new Map((prev?.entries ?? []).map(e => [e.id, e]))
  const del = { ...(prev?.del ?? {}) }
  const ids = new Set(entries.map(e => e.id))
  for (const id of old.keys()) if (!ids.has(id)) del[id] = now
  for (const id of ids) delete del[id]
  const next = entries.map(e => {
    const o = old.get(e.id)
    if (o && JSON.stringify({ ...o, u: 0 }) === JSON.stringify({ ...e, u: 0 })) return { ...e, u: o.u ?? o.t }
    return { ...e, u: now }
  })
  await tx.store.put({ date, entries: next, del, u: now })
  await tx.done
}
export async function saveFood(f: Food) { await (await db()).put('foods', { ...f, deleted: undefined, u: Date.now() }) }
export async function deleteFood(id: string) {
  const d = await db(), f = await d.get('foods', id)
  if (f) await d.put('foods', { ...f, deleted: true, u: Date.now() })
}
export async function saveSettings(s: Settings) { await (await db()).put('kv', { ...s, u: Date.now() }, 'settings') }

export interface Snapshot { days: Day[]; foods: Food[]; settings: Settings | null }
export async function snapshot(): Promise<Snapshot> {
  const d = await db()
  const [days, foods, settings] = await Promise.all([d.getAll('days'), d.getAll('foods'), d.get('kv', 'settings')])
  return { days, foods, settings: (settings as Settings | undefined) ?? null }
}
export async function writeSnapshot(s: Snapshot) {
  const d = await db()
  const tx = d.transaction(['days', 'foods', 'kv'], 'readwrite')
  // Nur schreiben, was neuer ist als der aktuelle Stand (falls während des Syncs lokal etwas geändert wurde)
  const ds = tx.objectStore('days'), fs = tx.objectStore('foods'), kv = tx.objectStore('kv')
  for (const x of s.days) { const cur = await ds.get(x.date); await ds.put(cur ? { date: x.date, ...mergeDay(cur, x) } : x) }
  for (const f of s.foods) { const cur = await fs.get(f.id); if (!cur || (f.u ?? 0) > (cur.u ?? 0)) await fs.put(f) }
  if (s.settings) { const cur = await kv.get('settings') as Settings | undefined; if (!cur || (s.settings.u ?? 0) > (cur.u ?? 0)) await kv.put(s.settings, 'settings') }
  await tx.done
}

export interface Backup { app: 'ernaehrung'; version: 1; exported: string; settings: Settings; foods: Food[]; days: Day[] }

export async function exportAll(): Promise<Backup> {
  const d = await db()
  const [days, foods, settings] = await Promise.all([d.getAll('days'), d.getAll('foods'), d.get('kv', 'settings')])
  return { app: 'ernaehrung', version: 1, exported: new Date().toISOString(), settings: (settings as Settings) ?? DEFAULT_SETTINGS, foods: foods.filter(f => !f.deleted), days: days.filter(x => x.entries.length) }
}

export async function importAll(b: Backup) {
  if (!b || b.app !== 'ernaehrung' || !Array.isArray(b.days) || !Array.isArray(b.foods)) throw new Error('Keine gültige Sicherungsdatei')
  const d = await db(), now = Date.now()
  const tx = d.transaction(['days', 'foods', 'kv'], 'readwrite')
  // Was nicht in der Sicherung ist, wird als gelöscht markiert (damit es auch per Sync verschwindet)
  for (const x of await tx.objectStore('days').getAll()) await tx.objectStore('days').put({ date: x.date, entries: [], u: now, del: { ...x.del, ...Object.fromEntries(x.entries.map(e => [e.id, now])) } })
  for (const f of await tx.objectStore('foods').getAll()) await tx.objectStore('foods').put({ ...f, deleted: true, u: now })
  for (const x of b.days) if (x?.date && Array.isArray(x.entries)) await tx.objectStore('days').put({ date: x.date, entries: x.entries.map(e => ({ ...e, u: now + 1 })), u: now })
  for (const f of b.foods) if (f?.id && Array.isArray(f.v)) await tx.objectStore('foods').put({ ...f, deleted: undefined, u: now })
  if (b.settings) await tx.objectStore('kv').put({ ...b.settings, u: now }, 'settings')
  await tx.done
}

export async function persist() {
  try { if (navigator.storage?.persist) await navigator.storage.persist() } catch { /* egal */ }
}
