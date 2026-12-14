import type { Macros } from './types'

// Format: ERN:Name~Gramm~kcal~Eiweiß~KH~Fett|Name2~…  (Werte gelten für die ganze Menge, Dezimalpunkt oder -komma)
export interface ImportItem { n: string; g: number; total: Macros }

const num = (s: string) => { const n = parseFloat(String(s ?? '').replace(',', '.')); return isFinite(n) && n >= 0 ? n : NaN }

export function parseCode(raw: string): ImportItem[] | null {
  let s = raw.trim()
  const h = s.match(/[#&?]add=([^&\s]+)/)
  if (h) s = 'ERN:' + h[1]
  try { s = decodeURIComponent(s.replace(/\+/g, ' ')) } catch { /* schon dekodiert */ }
  const m = s.match(/ERN:\s*([\s\S]+)/i)
  if (!m) return null
  const items: ImportItem[] = []
  for (const part of m[1].split(/\||\n/)) {
    const f = part.split('~').map(x => x.trim())
    if (f.length < 6 || !f[0]) continue
    const [g, k, p, c, fat] = f.slice(1, 6).map(num)
    if (!(g > 0) || [k, p, c, fat].some(isNaN)) continue
    items.push({ n: f[0].slice(0, 100), g, total: [k, p, c, fat] })
  }
  return items.length ? items : null
}

export const per100 = (it: ImportItem): Macros => it.total.map(x => Math.round(x / it.g * 1000) / 10) as Macros
