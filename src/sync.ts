import { snapshot, writeSnapshot, type Snapshot } from './db'
import type { Day, Food, Settings } from './types'
import { mergeDay } from './merge'

// Sync über ein privates (secret) GitHub-Gist. Token und Gist-ID bleiben nur auf dem jeweiligen Gerät.
const LS = 'ern-sync'
const FILE = 'ernaehrung-sync.json'
const DESC = 'Ernährungs-Tracker Sync (nicht bearbeiten)'
const API = 'https://api.github.com'

export interface SyncConf { token: string; gistId?: string; last?: number; login?: string }
export const getConf = (): SyncConf | null => { try { return JSON.parse(localStorage.getItem(LS) || 'null') } catch { return null } }
const setConf = (c: SyncConf | null) => c ? localStorage.setItem(LS, JSON.stringify(c)) : localStorage.removeItem(LS)

type Status = { state: 'off' | 'idle' | 'busy' | 'error'; msg?: string; last?: number }
let status: Status = getConf() ? { state: 'idle', last: getConf()?.last } : { state: 'off' }
const subs = new Set<(s: Status) => void>()
const emit = (s: Status) => { status = s; subs.forEach(f => f(s)) }
export const getStatus = () => status
export const onStatus = (f: (s: Status) => void) => { subs.add(f); return () => { subs.delete(f) } }

type RDay2 = Omit<Day, 'date'>
interface Remote { v: 1; days: Record<string, RDay2>; foods: Record<string, Food>; settings: Settings | null }

async function gh(path: string, token: string, init: RequestInit = {}) {
  const r = await fetch(API + path, { ...init, headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', ...init.headers }, cache: 'no-store' })
  if (r.status === 401) throw new Error('Token ungültig oder abgelaufen')
  if (r.status === 403 || r.status === 404) throw new Error('Kein Zugriff aufs Gist. Hat der Token das Recht „gist“?')
  if (!r.ok) throw new Error('GitHub antwortet mit Fehler ' + r.status)
  return r.json()
}

const toRemote = (s: Snapshot): Remote => ({
  v: 1,
  days: Object.fromEntries(s.days.map(d => [d.date, { entries: d.entries, del: d.del ?? {}, u: d.u ?? 0 }])),
  foods: Object.fromEntries(s.foods.map(f => [f.id, f])),
  settings: s.settings,
})

// Lebensmittel und Einstellungen: die neuere Änderung gewinnt.
export function merge(a: Remote, b: Remote): Remote {
  const days = { ...a.days }
  for (const [k, v] of Object.entries(b.days)) days[k] = days[k] ? mergeDay(days[k], v) : v
  const foods = { ...a.foods }
  for (const [k, v] of Object.entries(b.foods)) if (!foods[k] || (v.u ?? 0) > (foods[k].u ?? 0)) foods[k] = v
  const settings = !a.settings ? b.settings : !b.settings ? a.settings : (b.settings.u ?? 0) > (a.settings.u ?? 0) ? b.settings : a.settings
  return { v: 1, days, foods, settings }
}

const stable = (r: Remote) => JSON.stringify(r, (_, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([x], [y]) => x < y ? -1 : 1)) : v)

async function findOrCreateGist(token: string): Promise<string> {
  for (let page = 1; page <= 5; page++) {
    const list = await gh(`/gists?per_page=100&page=${page}`, token)
    const hit = list.find((g: { description: string; files: Record<string, unknown> }) => g.description === DESC && g.files[FILE])
    if (hit) return hit.id
    if (list.length < 100) break
  }
  const g = await gh('/gists', token, { method: 'POST', body: JSON.stringify({ description: DESC, public: false, files: { [FILE]: { content: stable(toRemote(await snapshot())) } } }) })
  return g.id
}

let running: Promise<boolean> | null = null
let again = false

/** Gibt true zurück, wenn sich lokale Daten geändert haben. */
export function syncNow(): Promise<boolean> {
  if (running) { again = true; return running }
  running = (async () => {
    let changed = false
    do {
      again = false
      changed = (await once()) || changed
    } while (again)
    return changed
  })().finally(() => { running = null })
  return running
}

async function once(): Promise<boolean> {
  const conf = getConf()
  if (!conf) { emit({ state: 'off' }); return false }
  if (!navigator.onLine) { emit({ state: 'idle', msg: 'Offline, wird später synchronisiert', last: conf.last }); return false }
  emit({ state: 'busy', last: conf.last })
  try {
    if (!conf.gistId) { conf.gistId = await findOrCreateGist(conf.token); setConf(conf) }
    const g = await gh('/gists/' + conf.gistId, conf.token)
    const f = g.files?.[FILE]
    let remote: Remote = { v: 1, days: {}, foods: {}, settings: null }
    if (f) {
      const text = f.truncated ? await fetch(f.raw_url, { cache: 'no-store' }).then(r => r.text()) : f.content
      try { const j = JSON.parse(text); if (j?.v === 1) remote = j } catch { /* leer/kaputt → neu schreiben */ }
    }
    const local = toRemote(await snapshot())
    const merged = merge(local, remote)
    const m = stable(merged)
    const localChanged = m !== stable(local)
    if (localChanged) {
      await writeSnapshot({
        days: Object.entries(merged.days).map(([date, d]) => ({ date, entries: d.entries, del: d.del, u: d.u })),
        foods: Object.values(merged.foods),
        settings: merged.settings,
      })
    }
    if (m !== stable(remote)) await gh('/gists/' + conf.gistId, conf.token, { method: 'PATCH', body: JSON.stringify({ files: { [FILE]: { content: m } } }) })
    conf.last = Date.now(); setConf(conf)
    emit({ state: 'idle', last: conf.last })
    return localChanged
  } catch (e) {
    emit({ state: 'error', msg: (e as Error).message || 'Sync fehlgeschlagen', last: conf.last })
    return false
  }
}

export async function connect(token: string) {
  token = token.trim()
  const me = await gh('/user', token).catch(e => { throw e })
  setConf({ token, login: me.login })
  emit({ state: 'idle' })
}
export function disconnect() { setConf(null); emit({ state: 'off' }) }
