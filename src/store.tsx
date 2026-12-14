import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as DB from './db'
import * as Sync from './sync'
import { BASE_FOODS } from './foods'
import type { Entry, Food, Settings } from './types'

interface ToastState { msg: string; undo?: () => void; id: number }

interface Store {
  ready: boolean
  days: Record<string, Entry[]>
  custom: Food[]
  allFoods: Food[]
  settings: Settings
  setDay: (date: string, entries: Entry[]) => void
  upsertFood: (f: Food) => void
  removeFood: (id: string) => void
  setSettings: (s: Settings) => void
  reload: () => Promise<void>
  runSync: () => Promise<void>
  toast: (msg: string, undo?: () => void) => void
  toastState: ToastState | null
  closeToast: () => void
}

const Ctx = createContext<Store | null>(null)
export const useStore = () => { const s = useContext(Ctx); if (!s) throw new Error('Store fehlt'); return s }

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [days, setDays] = useState<Record<string, Entry[]>>({})
  const [custom, setCustom] = useState<Food[]>([])
  const [settings, setSettingsState] = useState<Settings>(DB.DEFAULT_SETTINGS)
  const [toastState, setToast] = useState<ToastState | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const reload = useCallback(async () => {
    const d = await DB.loadAll()
    setDays(d.days); setCustom(d.foods.sort((a, b) => a.n.localeCompare(b.n, 'de'))); setSettingsState(d.settings); setReady(true)
  }, [])
  useEffect(() => { reload(); DB.persist() }, [reload])

  // Sync: beim Start, beim Zurückkehren in die App, wenn wieder online und kurz nach jeder Änderung
  const syncTimer = useRef<number | undefined>(undefined)
  const runSync = useCallback(async () => { if (await Sync.syncNow()) await reload() }, [reload])
  const scheduleSync = useCallback(() => { window.clearTimeout(syncTimer.current); syncTimer.current = window.setTimeout(runSync, 1500) }, [runSync])
  useEffect(() => {
    runSync()
    const vis = () => { if (document.visibilityState === 'visible') runSync() }
    document.addEventListener('visibilitychange', vis); addEventListener('online', runSync); addEventListener('focus', vis)
    return () => { document.removeEventListener('visibilitychange', vis); removeEventListener('online', runSync); removeEventListener('focus', vis) }
  }, [runSync])

  const toast = useCallback((msg: string, undo?: () => void) => {
    window.clearTimeout(timer.current)
    setToast({ msg, undo, id: Date.now() })
    timer.current = window.setTimeout(() => setToast(null), undo ? 6000 : 2500)
  }, [])
  const closeToast = useCallback(() => { window.clearTimeout(timer.current); setToast(null) }, [])
  const fail = useCallback(() => toast('Speichern fehlgeschlagen'), [toast])

  const setDay = useCallback((date: string, entries: Entry[]) => {
    setDays(d => { const n = { ...d }; if (entries.length) n[date] = entries; else delete n[date]; return n })
    DB.saveDay(date, entries).then(scheduleSync, fail)
  }, [fail, scheduleSync])
  const upsertFood = useCallback((f: Food) => {
    setCustom(c => [...c.filter(x => x.id !== f.id), f].sort((a, b) => a.n.localeCompare(b.n, 'de')))
    DB.saveFood(f).then(scheduleSync, fail)
  }, [fail, scheduleSync])
  const removeFood = useCallback((id: string) => { setCustom(c => c.filter(x => x.id !== id)); DB.deleteFood(id).then(scheduleSync, fail) }, [fail, scheduleSync])
  const setSettings = useCallback((s: Settings) => { setSettingsState(s); DB.saveSettings(s).then(scheduleSync, fail) }, [fail, scheduleSync])

  const allFoods = useMemo(() => [...custom, ...BASE_FOODS], [custom])
  const value = { ready, days, custom, allFoods, settings, setDay, upsertFood, removeFood, setSettings, reload, runSync, toast, toastState, closeToast }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
