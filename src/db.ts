import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Day, Food, Settings } from './types'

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
  for (const x of days) map[x.date] = x.entries
  const s = (settings as Settings | undefined) ?? DEFAULT_SETTINGS
  return { days: map, foods, settings: { ...DEFAULT_SETTINGS, ...s, prof: { ...DEFAULT_SETTINGS.prof, ...s.prof } } }
}

export async function saveDay(date: string, entries: Day['entries']) {
  const d = await db()
  if (entries.length) await d.put('days', { date, entries })
  else await d.delete('days', date)
}
export async function saveFood(f: Food) { await (await db()).put('foods', f) }
export async function deleteFood(id: string) { await (await db()).delete('foods', id) }
export async function saveSettings(s: Settings) { await (await db()).put('kv', s, 'settings') }

export interface Backup { app: 'ernaehrung'; version: 1; exported: string; settings: Settings; foods: Food[]; days: Day[] }

export async function exportAll(): Promise<Backup> {
  const d = await db()
  const [days, foods, settings] = await Promise.all([d.getAll('days'), d.getAll('foods'), d.get('kv', 'settings')])
  return { app: 'ernaehrung', version: 1, exported: new Date().toISOString(), settings: (settings as Settings) ?? DEFAULT_SETTINGS, foods, days }
}

export async function importAll(b: Backup) {
  if (!b || b.app !== 'ernaehrung' || !Array.isArray(b.days) || !Array.isArray(b.foods)) throw new Error('Keine gültige Sicherungsdatei')
  const d = await db()
  const tx = d.transaction(['days', 'foods', 'kv'], 'readwrite')
  await Promise.all([tx.objectStore('days').clear(), tx.objectStore('foods').clear()])
  for (const x of b.days) if (x?.date && Array.isArray(x.entries)) await tx.objectStore('days').put(x)
  for (const f of b.foods) if (f?.id && Array.isArray(f.v)) await tx.objectStore('foods').put(f)
  if (b.settings) await tx.objectStore('kv').put(b.settings, 'settings')
  await tx.done
}

export async function persist() {
  try { if (navigator.storage?.persist) await navigator.storage.persist() } catch { /* egal */ }
}
