import { useState } from 'react'
import { per100, type ImportItem } from '../importcode'
import type { MealKey } from '../types'
import { MEALS, r0 } from '../util'

interface Props { items: ImportItem[]; meal: MealKey; dayLabel: string; onSave: (items: ImportItem[], meal: MealKey, saveFoods: boolean) => void; onClose: () => void }

export default function ImportSheet({ items: init, meal: m0, dayLabel, onSave, onClose }: Props) {
  const [items, setItems] = useState(init.map(it => ({ ...it, on: true, gs: String(it.g) })))
  const [meal, setMeal] = useState<MealKey>(m0)
  const [saveFoods, setSaveFoods] = useState(false)
  const chosen = items.filter(i => i.on).map(i => {
    const g = parseFloat(i.gs.replace(',', '.'))
    if (!(g > 0) || g === i.g) return i
    const v = per100(i)
    return { ...i, g, total: v.map(x => x * g / 100) as ImportItem['total'] }
  })
  const sum = chosen.reduce((a, i) => a + i.total[0], 0)
  return (
    <div className="sheet-bg" onClick={onClose}>
      <form className="sheet" onClick={e => e.stopPropagation()} onSubmit={e => { e.preventDefault(); if (chosen.length) onSave(chosen, meal, saveFoods) }} role="dialog" aria-modal="true" aria-label="Mahlzeit übernehmen">
        <div className="sheet-head"><h2>Mahlzeit übernehmen</h2><button type="button" className="icon" onClick={onClose} aria-label="Schließen">×</button></div>
        <p className="note">Für {dayLabel}. Mengen kannst du anpassen, die Nährwerte rechnen mit.</p>
        {items.map((it, i) => {
          const g = parseFloat(it.gs.replace(',', '.')), t = per100(it).map(x => g > 0 ? x * g / 100 : 0)
          return (
          <div className="entry" key={i}>
            <input type="checkbox" checked={it.on} onChange={e => setItems(x => x.map((y, j) => j === i ? { ...y, on: e.target.checked } : y))} aria-label={it.n + ' übernehmen'} style={{ width: 22, minHeight: 22 }} />
            <div className="entry-main"><b>{it.n}</b><small>{r0(t[0])} kcal · E {r0(t[1])} · K {r0(t[2])} · F {r0(t[3])} g</small></div>
            <label className="gram"><input inputMode="decimal" value={it.gs} onChange={e => setItems(x => x.map((y, j) => j === i ? { ...y, gs: e.target.value } : y))} aria-label="Gramm" />g</label>
          </div>
          )
        })}
        <label>Mahlzeit<select value={meal} onChange={e => setMeal(e.target.value as MealKey)}>{MEALS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label className="check"><input type="checkbox" checked={saveFoods} onChange={e => setSaveFoods(e.target.checked)} /> Auch als eigene Lebensmittel speichern</label>
        <div className="preview"><b>{r0(sum)} kcal</b><span>{chosen.length} von {items.length} Positionen</span></div>
        <button className="pri" disabled={!chosen.length}>Eintragen</button>
      </form>
    </div>
  )
}
