import { useEffect, useRef, useState } from 'react'
import type { Entry, Food, MealKey } from '../types'
import { MEALS, r0, r1, total } from '../util'

interface Props {
  food?: Food
  entry?: Entry
  meal: MealKey
  onSave: (r: { g: number; qty?: number; meal: MealKey }) => void
  onDelete?: () => void
  onClose: () => void
}

export default function AmountSheet({ food, entry, meal: initMeal, onSave, onDelete, onClose }: Props) {
  const name = entry?.n ?? food?.n ?? ''
  const v = entry?.v ?? food!.v
  const pn = entry?.pn ?? food?.pn
  const pg = entry?.pg ?? food?.pg
  const hasPortion = !!(pn && pg)
  const [unit, setUnit] = useState<'g' | 'p'>(entry ? (entry.qty && hasPortion ? 'p' : 'g') : hasPortion ? 'p' : 'g')
  const [amount, setAmount] = useState<string>(() => {
    if (entry) return String(entry.qty && hasPortion ? entry.qty : entry.g).replace('.', ',')
    return hasPortion ? '1' : '100'
  })
  const [meal, setMeal] = useState<MealKey>(entry?.meal ?? initMeal)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { ref.current?.select() }, [])
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [onClose])

  const num = parseFloat(amount.replace(',', '.'))
  const grams = unit === 'p' && pg ? num * pg : num
  const valid = num > 0 && isFinite(num)
  const t = total([{ v, g: valid ? grams : 0 }])

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!valid) { ref.current?.focus(); return }
    onSave({ g: Math.round(grams * 10) / 10, qty: unit === 'p' ? num : undefined, meal })
  }

  return (
    <div className="sheet-bg" onClick={onClose}>
      <form className="sheet" onSubmit={submit} onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={name}>
        <div className="sheet-head">
          <h2>{name}</h2>
          <button type="button" className="icon" onClick={onClose} aria-label="Schließen">×</button>
        </div>
        <p className="note">{r0(v[0])} kcal · E {r1(v[1])} · K {r1(v[2])} · F {r1(v[3])} g pro 100 g</p>
        <div className="row2">
          <label>Menge
            <input ref={ref} inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} aria-invalid={!valid} />
          </label>
          <label>Einheit
            <select value={unit} onChange={e => {
              const u = e.target.value as 'g' | 'p'
              if (valid && pg) setAmount(String(u === 'p' ? Math.round(grams / pg * 100) / 100 : Math.round(grams)).replace('.', ','))
              setUnit(u)
            }}>
              <option value="g">Gramm</option>
              {hasPortion && <option value="p">{pn} ({r0(pg!)} g)</option>}
            </select>
          </label>
        </div>
        {hasPortion && unit === 'p' && <div className="chips">{[0.5, 1, 2, 3].map(q => <button type="button" key={q} onClick={() => setAmount(String(q).replace('.', ','))}>{r1(q)} {pn}</button>)}</div>}
        {unit === 'g' && <div className="chips">{[50, 100, 150, 200].map(q => <button type="button" key={q} onClick={() => setAmount(String(q))}>{q} g</button>)}</div>}
        <label>Mahlzeit
          <select value={meal} onChange={e => setMeal(e.target.value as MealKey)}>
            {MEALS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
        <div className="preview">
          <b>{r0(t[0])} kcal</b><span>Eiweiß {r1(t[1])} g</span><span>Kohlenh. {r1(t[2])} g</span><span>Fett {r1(t[3])} g</span>
          {unit === 'p' && valid && <span>= {r0(grams)} g</span>}
        </div>
        <div className="sheet-actions">
          {onDelete && <button type="button" className="sec danger" onClick={onDelete}>Löschen</button>}
          <button className="pri" type="submit">{entry ? 'Speichern' : 'Hinzufügen'}</button>
        </div>
      </form>
    </div>
  )
}
