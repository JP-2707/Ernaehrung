import { useEffect, useMemo, useState } from 'react'
import { BASE_FOODS } from '../foods'
import { useStore } from '../store'
import type { Food } from '../types'
import { norm, r0, r1, uid } from '../util'

const num = (s: string) => { const n = parseFloat(String(s).replace(',', '.')); return isFinite(n) && n >= 0 ? n : 0 }
const str = (n?: number) => n == null ? '' : String(n).replace('.', ',')
const empty = { id: '', n: '', k: '', p: '', c: '', f: '', pn: '', pg: '', barcode: '' }

export default function Foods({ prefill, onUse }: { prefill: string; onUse: (f: Food) => void }) {
  const { custom, upsertFood, removeFood, toast } = useStore()
  const [form, setForm] = useState({ ...empty, n: prefill })
  const [filter, setFilter] = useState('')
  useEffect(() => { if (prefill) setForm({ ...empty, n: prefill }) }, [prefill])

  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [k]: e.target.value }))
  function submit(e: React.FormEvent) {
    e.preventDefault()
    const f: Food = { id: form.id || uid('c'), n: form.n.trim(), v: [num(form.k), num(form.p), num(form.c), num(form.f)] }
    if (!f.n) return
    if (form.pn.trim() && num(form.pg) > 0) { f.pn = form.pn.trim(); f.pg = num(form.pg) }
    if (form.barcode) f.barcode = form.barcode
    upsertFood(f); toast(form.id ? 'Änderungen gespeichert' : f.n + ' angelegt'); setForm(empty)
  }
  function edit(f: Food) {
    setForm({ id: f.id, n: f.n, k: str(f.v[0]), p: str(f.v[1]), c: str(f.v[2]), f: str(f.v[3]), pn: f.pn ?? '', pg: str(f.pg), barcode: f.barcode ?? '' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  function del(f: Food) { removeFood(f.id); toast(f.n + ' gelöscht', () => upsertFood(f)) }

  const base = useMemo(() => { const s = norm(filter.trim()); return s ? BASE_FOODS.filter(f => norm(f.n).includes(s)) : BASE_FOODS }, [filter])
  const kcalCheck = num(form.p) * 4 + num(form.c) * 4 + num(form.f) * 9

  return (
    <div className="stack">
      <form className="card" onSubmit={submit}>
        <h2>{form.id ? 'Lebensmittel bearbeiten' : 'Eigenes Lebensmittel anlegen'}</h2>
        <label>Name<input value={form.n} onChange={set('n')} required maxLength={100} placeholder="z. B. Omas Linsensuppe" /></label>
        <p className="note">Nährwerte pro 100 g, steht meist auf der Packung.</p>
        <div className="row2">
          <label>Kalorien (kcal)<input inputMode="decimal" value={form.k} onChange={set('k')} required /></label>
          <label>Eiweiß (g)<input inputMode="decimal" value={form.p} onChange={set('p')} /></label>
          <label>Kohlenhydrate (g)<input inputMode="decimal" value={form.c} onChange={set('c')} /></label>
          <label>Fett (g)<input inputMode="decimal" value={form.f} onChange={set('f')} /></label>
          <label>Portion (optional)<input value={form.pn} onChange={set('pn')} maxLength={30} placeholder="z. B. Teller" /></label>
          <label>Portion in g<input inputMode="decimal" value={form.pg} onChange={set('pg')} /></label>
        </div>
        {kcalCheck > 0 && num(form.k) > 0 && Math.abs(kcalCheck - num(form.k)) > Math.max(25, num(form.k) * 0.2) &&
          <p className="note warn">Die Makros ergeben etwa {r0(kcalCheck)} kcal. Bitte die Werte prüfen.</p>}
        <div className="sheet-actions">
          {form.id && <button type="button" className="sec" onClick={() => setForm(empty)}>Abbrechen</button>}
          <button className="pri">Speichern</button>
        </div>
      </form>

      <section>
        <h2>Meine Lebensmittel</h2>
        {custom.length === 0 && <p className="note">Noch keine eigenen Lebensmittel. Lege oben eins an oder scanne einen Barcode.</p>}
        {custom.map(f => (
          <div className="entry" key={f.id}>
            <button className="entry-main" onClick={() => onUse(f)}>
              <b>{f.n}</b>
              <small>{r0(f.v[0])} kcal · E {r1(f.v[1])} · K {r1(f.v[2])} · F {r1(f.v[3])} g /100 g{f.pn ? ` · 1 ${f.pn} = ${r0(f.pg!)} g` : ''}{f.barcode ? ' · ▥' : ''}</small>
            </button>
            <button className="sec small" onClick={() => edit(f)}>Bearbeiten</button>
            <button className="icon del" onClick={() => del(f)} aria-label={f.n + ' löschen'}>×</button>
          </div>
        ))}
      </section>

      <section>
        <h2>Eingebaute Lebensmittel ({BASE_FOODS.length})</h2>
        <input type="search" placeholder="Filtern" value={filter} onChange={e => setFilter(e.target.value)} aria-label="Eingebaute Lebensmittel filtern" />
        <p className="note">Durchschnittswerte pro 100 g. Markenprodukte können abweichen. Antippen zum Eintragen.</p>
        <div className="tablewrap">
          <table>
            <thead><tr><th>Lebensmittel</th><th>kcal</th><th>E</th><th>K</th><th>F</th></tr></thead>
            <tbody>{base.map(f => (
              <tr key={f.id} onClick={() => onUse(f)}><td>{f.n}</td><td>{r0(f.v[0])}</td><td>{r1(f.v[1])}</td><td>{r1(f.v[2])}</td><td>{r1(f.v[3])}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
