import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../store'
import type { Entry, Food, MealKey } from '../types'
import { MEALS, addDays, amountLabel, dayName, defaultMeal, norm, r0, today, total, uid } from '../util'
import AmountSheet from './AmountSheet'
import ImportSheet from './ImportSheet'
import { parseCode, per100, type ImportItem } from '../importcode'
import Summary from './Summary'

interface Props { day: string; setDay: (d: string) => void; go: (tab: 'scan' | 'foods', prefill?: string) => void; pending: Food | null; clearPending: () => void; incoming: ImportItem[] | null; clearIncoming: () => void }

export default function Diary({ day, setDay, go, pending, clearPending, incoming, clearIncoming }: Props) {
  const { days, allFoods, settings, setDay: saveDay, toast, upsertFood } = useStore()
  const entries = days[day] ?? []
  const yesterday = days[addDays(day, -1)] ?? []
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState<{ food: Food; meal: MealKey } | null>(null)
  const [editing, setEditing] = useState<Entry | null>(null)
  const [targetMeal, setTargetMeal] = useState<MealKey>(defaultMeal)
  useEffect(() => { if (pending) { setAdding({ food: pending, meal: targetMeal }); clearPending() } }, [pending, clearPending, targetMeal])
  const [imp, setImp] = useState<ImportItem[] | null>(null)
  const [paste, setPaste] = useState<string | null>(null)
  useEffect(() => { if (incoming) { setImp(incoming); clearIncoming() } }, [incoming, clearIncoming])
  function tryCode(text: string) {
    const items = parseCode(text)
    if (!items) { toast('Kein gültiger Code gefunden'); return }
    setPaste(null); setImp(items)
  }
  async function fromClipboard() {
    try { const t = await navigator.clipboard.readText(); if (parseCode(t)) tryCode(t); else { setPaste(t); toast('Kein Code in der Zwischenablage') } }
    catch { toast('Kein Zugriff auf die Zwischenablage, bitte unten einfügen') }
  }
  function importItems(items: ImportItem[], meal: MealKey, saveFoods: boolean) {
    const before = entries, d = day, now = Date.now()
    const add = items.map((it, i) => {
      const v = per100(it)
      let foodId: string | undefined
      if (saveFoods) { const f: Food = { id: uid('c'), n: it.n, v, pn: 'Portion', pg: it.g }; upsertFood(f); foodId = f.id }
      return { id: uid('e'), foodId, n: it.n, meal, g: Math.round(it.g * 10) / 10, v, t: now + i } as Entry
    })
    saveDay(d, [...entries, ...add]); setImp(null)
    toast(add.length + ' Positionen eingetragen', () => saveDay(d, before))
  }
  const mealName = MEALS.find(m => m[0] === targetMeal)![1]

  const hits = useMemo(() => {
    const s = norm(q.trim()); if (!s) return []
    const w = s.split(/\s+/)
    return allFoods.filter(f => { const n = norm(f.n); return w.every(x => n.includes(x)) })
      .sort((a, b) => norm(a.n).indexOf(w[0]) - norm(b.n).indexOf(w[0])).slice(0, 10)
  }, [q, allFoods])

  const recent = useMemo(() => {
    const all: Entry[] = []; for (const d in days) all.push(...days[d])
    all.sort((a, b) => b.t - a.t)
    const seen = new Set<string>(), out: Entry[] = []
    for (const e of all) { if (seen.has(e.n)) continue; seen.add(e.n); out.push(e); if (out.length >= 8) break }
    return out
  }, [days])

  const foodFor = (e: Entry): Food => allFoods.find(f => f.id === e.foodId) ?? allFoods.find(f => f.n === e.n) ?? { id: 'r', n: e.n, v: e.v, pn: e.pn, pg: e.pg }

  function add(food: Food, r: { g: number; qty?: number; meal: MealKey }) {
    const e: Entry = { id: uid('e'), foodId: food.id, n: food.n, meal: r.meal, g: r.g, v: [...food.v] as Entry['v'], t: Date.now() }
    if (r.qty && food.pn && food.pg) { e.qty = r.qty; e.pn = food.pn; e.pg = food.pg }
    saveDay(day, [...entries, e]); setAdding(null); setQ(''); toast(food.n + ' hinzugefügt')
  }
  function update(old: Entry, r: { g: number; qty?: number; meal: MealKey }) {
    const e: Entry = { ...old, g: r.g, meal: r.meal, qty: r.qty }
    if (!r.qty) delete e.qty
    saveDay(day, entries.map(x => x.id === old.id ? e : x)); setEditing(null)
  }
  function remove(e: Entry) {
    const before = entries, d = day
    saveDay(d, entries.filter(x => x.id !== e.id)); setEditing(null)
    toast(e.n + ' gelöscht', () => saveDay(d, before))
  }
  function copyYesterday() {
    const before = entries, d = day
    const copied = yesterday.map(x => ({ ...x, v: [...x.v] as Entry['v'], id: uid('e'), t: Date.now() }))
    saveDay(d, [...entries, ...copied])
    toast(copied.length + ' Einträge vom Vortag übernommen', () => saveDay(d, before))
  }

  return (
    <>
      <div className="datenav">
        <button className="icon" onClick={() => setDay(addDays(day, -1))} aria-label="Vorheriger Tag">‹</button>
        <button className="dlabel" onClick={() => setDay(today())}>{dayName(day, true)}</button>
        <button className="icon" onClick={() => setDay(addDays(day, 1))} aria-label="Nächster Tag">›</button>
      </div>
      <Summary t={total(entries)} g={settings.goals} />
      {!settings.setTouched && <p className="hint">Tipp: Unter „Ziele“ kannst du deine Tagesziele berechnen lassen.</p>}

      <div className="search card">
        <div className="search-row">
          <input type="search" placeholder={`Suchen (${mealName}) …`} value={q} onChange={e => setQ(e.target.value)} aria-label="Lebensmittel suchen"
            onKeyDown={e => { if (e.key === 'Enter' && hits[0]) setAdding({ food: hits[0], meal: targetMeal }) }} />
          <button className="sec scanbtn" onClick={() => go('scan')} aria-label="Barcode scannen">▥ Scan</button>
        </div>
        {q.trim() && (
          <ul className="results">
            {hits.map(f => (
              <li key={f.id}><button onClick={() => setAdding({ food: f, meal: targetMeal })}>
                <span>{f.n}{!f.builtin && <em> eigenes</em>}</span><small>{r0(f.v[0])} kcal/100 g</small>
              </button></li>
            ))}
            <li><button onClick={() => go('foods', q.trim())}><span>„{q.trim()}“ als eigenes Lebensmittel anlegen</span></button></li>
          </ul>
        )}
        {!q.trim() && recent.length > 0 && (
          <div><h3 className="small-h">Zuletzt gegessen</h3>
            <div className="chips">{recent.map(e => <button key={e.id} onClick={() => setAdding({ food: foodFor(e), meal: targetMeal })}>{e.n}</button>)}</div>
          </div>
        )}
      </div>

      <div className="sheet-actions" style={{ marginBottom: 12 }}>
        <button className="sec" onClick={fromClipboard}>Code einfügen</button>
        <button className="sec" onClick={() => setPaste(paste == null ? '' : null)}>{paste == null ? 'Code eintippen' : 'Schließen'}</button>
      </div>
      {paste != null && (
        <form className="card pastebox" style={{ marginBottom: 14 }} onSubmit={e => { e.preventDefault(); tryCode(paste) }}>
          <textarea value={paste} onChange={e => setPaste(e.target.value)} placeholder="ERN:Name~Gramm~kcal~Eiweiß~KH~Fett|…" aria-label="Code von Claude" />
          <button className="pri">Übernehmen</button>
        </form>
      )}
      {yesterday.length > 0 && (
        <button className="sec wide" onClick={copyYesterday}>Vortag übernehmen ({yesterday.length} Einträge)</button>
      )}

      {MEALS.map(([k, l]) => {
        const m = entries.filter(e => e.meal === k), t = total(m)
        return (
          <section className="meal" key={k}>
            <div className="meal-h"><h3>{l}</h3><span>{r0(t[0])} kcal</span></div>
            {m.length === 0 && <p className="none">Noch nichts</p>}
            {m.map(e => {
              const et = total([e])
              return (
                <div className="entry" key={e.id}>
                  <button className="entry-main" onClick={() => setEditing(e)}>
                    <b>{e.n}</b>
                    <small>{amountLabel(e)} · E {r0(et[1])} · K {r0(et[2])} · F {r0(et[3])} g</small>
                  </button>
                  <span className="ek">{r0(et[0])}<small> kcal</small></span>
                  <button className="icon del" onClick={() => remove(e)} aria-label={e.n + ' löschen'}>×</button>
                </div>
              )
            })}
            <button className="addmeal" onClick={() => { setTargetMeal(k); const i = document.querySelector<HTMLInputElement>('.search input'); i?.scrollIntoView({ block: 'center' }); i?.focus() }}>+ Hinzufügen</button>
          </section>
        )
      })}

      {imp && <ImportSheet items={imp} meal={targetMeal} dayLabel={dayName(day, true)} onClose={() => setImp(null)} onSave={importItems} />}
      {adding && <AmountSheet food={adding.food} meal={adding.meal} onClose={() => setAdding(null)} onSave={r => add(adding.food, r)} />}
      {editing && <AmountSheet entry={editing} meal={editing.meal} onClose={() => setEditing(null)} onSave={r => update(editing, r)} onDelete={() => remove(editing)} />}
    </>
  )
}
