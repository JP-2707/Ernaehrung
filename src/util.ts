import type { Entry, Macros, MealKey } from './types'

export const MEALS: [MealKey, string][] = [['fr', 'Frühstück'], ['mi', 'Mittagessen'], ['ab', 'Abendessen'], ['sn', 'Snacks']]
export const r0 = (n: number) => Math.round(+n || 0).toLocaleString('de-DE')
export const r1 = (n: number) => (Math.round((+n || 0) * 10) / 10).toLocaleString('de-DE')
const pad = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
export const today = () => iso(new Date())
export const parseDay = (s: string) => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c) }
export const addDays = (s: string, n: number) => { const d = parseDay(s); d.setDate(d.getDate() + n); return iso(d) }
export const norm = (s: string) => String(s).toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '')
export const uid = (p: string) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
export const total = (es: Pick<Entry, 'v' | 'g'>[]): Macros =>
  es.reduce<Macros>((a, e) => { for (let i = 0; i < 4; i++) a[i] += (+e.v[i] || 0) * (+e.g || 0) / 100; return a }, [0, 0, 0, 0])
export function dayName(d: string, long = false) {
  const t = today()
  if (d === t) return 'Heute'
  if (d === addDays(t, -1)) return 'Gestern'
  if (d === addDays(t, 1)) return 'Morgen'
  return parseDay(d).toLocaleDateString('de-DE', long ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' })
}
export function defaultMeal(): MealKey {
  const n = new Date(), h = n.getHours() + n.getMinutes() / 60
  return h < 10.5 ? 'fr' : h < 14.5 ? 'mi' : h < 17.5 ? 'sn' : 'ab'
}
export const amountLabel = (e: Entry) => e.qty && e.pn ? `${r1(e.qty)} ${e.pn} (${r0(e.g)} g)` : `${r0(e.g)} g`
