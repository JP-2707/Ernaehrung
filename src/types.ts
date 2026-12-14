export type Macros = [number, number, number, number] // kcal, Eiweiß, KH, Fett
export type MealKey = 'fr' | 'mi' | 'ab' | 'sn'

export interface Food {
  id: string
  n: string
  v: Macros // pro 100 g
  pn?: string // Portionsname, z. B. „Stück“
  pg?: number // Gramm pro Portion
  barcode?: string
  builtin?: boolean
}

export interface Entry {
  id: string
  foodId?: string
  n: string
  meal: MealKey
  g: number // Gramm gesamt
  v: Macros // pro 100 g
  qty?: number // Anzahl Portionen, falls per Portion eingetragen
  pn?: string
  pg?: number
  t: number
}

export interface Goals { k: number; p: number; c: number; f: number }
export type MacroPreset = 'bal' | 'pro' | 'low' | 'end'
export interface Profile {
  sex: 'm' | 'w'
  age: number
  h: number
  w: number
  bf: number
  act: number
  goalPct: number
  mac: MacroPreset
  ppk: number
}
export interface Settings { goals: Goals; prof: Profile; setTouched: boolean }
export interface Day { date: string; entries: Entry[] }
