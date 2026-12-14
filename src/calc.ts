import type { Goals, MacroPreset, Profile } from './types'

export const PRESETS: Record<MacroPreset, { label: string; pk: number; fat: number }> = {
  bal: { label: 'Ausgewogen', pk: 1.8, fat: 0.3 },
  pro: { label: 'Eiweißreich', pk: 2.2, fat: 0.28 },
  low: { label: 'Low Carb', pk: 2.0, fat: 0.45 },
  end: { label: 'Ausdauer (viele Kohlenhydrate)', pk: 1.6, fat: 0.22 },
}

export const ACTIVITY: [number, string][] = [
  [1.2, 'Kaum Bewegung (Bürojob, kein Sport)'],
  [1.375, 'Leicht aktiv (1–3× Sport pro Woche)'],
  [1.55, 'Mäßig aktiv (3–5× Sport pro Woche)'],
  [1.725, 'Sehr aktiv (6–7× Sport pro Woche)'],
  [1.9, 'Extrem aktiv (körperliche Arbeit + Sport)'],
]

export interface CalcResult { ok: true; bmr: number; tdee: number; katch: boolean; goals: Goals; perWeek: number; lowCarbWarn: boolean }

export function calculate(p: Profile): CalcResult | { ok: false } {
  const { sex, age, h, w, bf, act, goalPct, mac, ppk } = p
  if (!(age > 0 && h > 0 && w > 0)) return { ok: false }
  const preset = PRESETS[mac] ?? PRESETS.bal
  const lbm = bf > 0 && bf < 70 ? w * (1 - bf / 100) : 0
  const bmr = lbm ? 370 + 21.6 * lbm : 10 * w + 6.25 * h - 5 * age + (sex === 'm' ? 5 : -161)
  const tdee = bmr * act
  const kT = Math.round(tdee * (1 + goalPct / 100) / 10) * 10
  // Eiweiß: frei gewählt pro kg Körpergewicht, sonst nach Vorlage auf ein Referenzgewicht bezogen
  const bmiW = 25 * (h / 100) ** 2
  const refW = lbm ? lbm / 0.85 : Math.min(w, Math.max(bmiW, w * 0.8))
  const prot = Math.round((ppk > 0 ? ppk * w : preset.pk * refW) * (goalPct < 0 && !(ppk > 0) ? 1.1 : 1))
  const fat = Math.round(kT * preset.fat / 9)
  const carbs = Math.max(0, Math.round((kT - prot * 4 - fat * 9) / 4))
  const k = prot * 4 + carbs * 4 + fat * 9
  return { ok: true, bmr, tdee, katch: !!lbm, goals: { k, p: prot, c: carbs, f: fat }, perWeek: (k - tdee) * 7 / 7700, lowCarbWarn: carbs < 50 && mac !== 'low' }
}
