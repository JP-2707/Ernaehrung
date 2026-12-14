import { useEffect, useRef, useState } from 'react'
import { ACTIVITY, PRESETS, calculate } from '../calc'
import { exportAll, importAll, type Backup } from '../db'
import { useStore } from '../store'
import SyncCard from './SyncCard'
import type { Goals as G, MacroPreset, Profile } from '../types'
import { r0, r1, today } from '../util'

const goalText = (p: number) => p === 0 ? 'Gewicht halten' : p < 0 ? `Abnehmen (${p} %)` : `Zunehmen (+${p} %)`

export default function Goals() {
  const { settings, setSettings, toast, reload, runSync } = useStore()
  const [g, setG] = useState<Record<keyof G, string>>(() => strG(settings.goals))
  const [p, setP] = useState<Profile>(settings.prof)
  const file = useRef<HTMLInputElement>(null)
  useEffect(() => { setG(strG(settings.goals)); setP(settings.prof) }, [settings])

  const res = calculate(p)
  const macroKcal = (+g.p || 0) * 4 + (+g.c || 0) * 4 + (+g.f || 0) * 9
  const upd = <K extends keyof Profile>(k: K, v: Profile[K]) => setP(x => ({ ...x, [k]: v }))

  function saveManual(e: React.FormEvent) {
    e.preventDefault()
    setSettings({ ...settings, setTouched: true, goals: { k: +g.k || 0, p: +g.p || 0, c: +g.c || 0, f: +g.f || 0 } })
    toast('Ziele gespeichert')
  }
  function apply() {
    if (!res.ok) return
    setSettings({ ...settings, setTouched: true, prof: p, goals: res.goals })
    toast('Berechnete Ziele übernommen')
  }
  async function doExport() {
    const data = await exportAll()
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' })
    const name = `ernaehrung-${today()}.json`
    const fileObj = new File([blob], name, { type: 'application/json' })
    if (navigator.canShare?.({ files: [fileObj] })) {
      try { await navigator.share({ files: [fileObj], title: 'Ernährungs-Sicherung' }); return } catch { /* Abbruch → Download */ }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  async function doImport(f: File) {
    try {
      const b = JSON.parse(await f.text()) as Backup
      if (!confirm(`Sicherung vom ${new Date(b.exported).toLocaleString('de-DE')} mit ${b.days?.length ?? 0} Tagen laden? Deine aktuellen Daten werden ersetzt.`)) return
      await importAll(b); await reload(); runSync(); toast('Daten importiert')
    } catch (e) { toast('Import fehlgeschlagen: ' + ((e as Error).message || 'ungültige Datei')) }
  }

  return (
    <div className="stack">
      <form className="card" onSubmit={saveManual}>
        <h2>Tagesziele</h2>
        <div className="row2">
          <label>Kalorien (kcal)<input inputMode="numeric" value={g.k} onChange={e => setG({ ...g, k: e.target.value })} /></label>
          <label>Eiweiß (g)<input inputMode="numeric" value={g.p} onChange={e => setG({ ...g, p: e.target.value })} /></label>
          <label>Kohlenhydrate (g)<input inputMode="numeric" value={g.c} onChange={e => setG({ ...g, c: e.target.value })} /></label>
          <label>Fett (g)<input inputMode="numeric" value={g.f} onChange={e => setG({ ...g, f: e.target.value })} /></label>
        </div>
        <p className="note">Deine Makros ergeben {r0(macroKcal)} kcal.</p>
        <button className="pri">Ziele speichern</button>
      </form>

      <div className="card">
        <h2>Ziele berechnen</h2>
        <div className="row2">
          <label>Geschlecht<select value={p.sex} onChange={e => upd('sex', e.target.value as 'm' | 'w')}><option value="m">männlich</option><option value="w">weiblich</option></select></label>
          <label>Alter<input type="number" inputMode="numeric" min={14} max={100} value={p.age || ''} onChange={e => upd('age', +e.target.value)} /></label>
          <label>Größe (cm)<input type="number" inputMode="numeric" min={120} max={230} value={p.h || ''} onChange={e => upd('h', +e.target.value)} /></label>
          <label>Gewicht (kg)<input type="number" inputMode="decimal" min={30} max={300} step="any" value={p.w || ''} onChange={e => upd('w', +e.target.value)} /></label>
          <label>Körperfett in % (optional)<input type="number" inputMode="decimal" min={3} max={60} step="any" placeholder="z. B. 18" value={p.bf || ''} onChange={e => upd('bf', +e.target.value)} /></label>
          <label>Aktivität<select value={p.act} onChange={e => upd('act', +e.target.value)}>{ACTIVITY.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        </div>
        <label>Ziel: <b>{goalText(p.goalPct)}</b>
          <input type="range" min={-25} max={15} step={1} value={p.goalPct} onChange={e => upd('goalPct', +e.target.value)} aria-valuetext={goalText(p.goalPct)} />
          <span className="range-legend"><span>−25 %</span><span>0</span><span>+15 %</span></span>
        </label>
        <label>Makro-Verteilung<select value={p.mac} onChange={e => upd('mac', e.target.value as MacroPreset)}>
          {(Object.keys(PRESETS) as MacroPreset[]).map(k => <option key={k} value={k}>{PRESETS[k].label}</option>)}
        </select></label>
        <label>Eiweiß pro kg Körpergewicht: <b>{p.ppk ? r1(p.ppk) + ' g/kg' : 'automatisch'}</b>
          <input type="range" min={0} max={3} step={0.1} value={p.ppk || 0} onChange={e => { const v = +e.target.value; upd('ppk', v < 0.8 ? 0 : v) }} />
          <span className="range-legend"><span>automatisch</span><span>1,5</span><span>3,0 g/kg</span></span>
        </label>

        {res.ok ? (
          <div className="calc">
            <div><span>Grundumsatz{res.katch ? ' (Katch-McArdle)' : ' (Mifflin-St Jeor)'}</span><b>{r0(res.bmr)} kcal</b></div>
            <div><span>Gesamtumsatz</span><b>{r0(res.tdee)} kcal</b></div>
            <div className="big"><span>Dein Ziel</span><span>{r0(res.goals.k)} kcal</span></div>
            <div><span>Eiweiß</span><b>{res.goals.p} g ({r1(res.goals.p / p.w)} g/kg)</b></div>
            <div><span>Kohlenhydrate</span><b>{res.goals.c} g</b></div>
            <div><span>Fett</span><b>{res.goals.f} g</b></div>
            <div><span>Geschätzte Veränderung</span><b>{Math.abs(res.perWeek) < 0.05 ? 'Gewicht halten' : (res.perWeek > 0 ? '+' : '−') + r1(Math.abs(res.perWeek)) + ' kg pro Woche'}</b></div>
            {res.lowCarbWarn && <p className="note warn">Sehr wenig Kohlenhydrate übrig. Wähle ein kleineres Defizit oder weniger Eiweiß.</p>}
            <button className="pri" onClick={apply}>Diese Ziele übernehmen</button>
          </div>
        ) : <p className="note">Bitte Alter, Größe und Gewicht eingeben.</p>}
        <p className="note">Grundumsatz nach Mifflin-St Jeor, mit Körperfettanteil nach Katch-McArdle. Die Wochenschätzung rechnet mit 7.700 kcal pro kg. Richtwerte, keine medizinische Beratung.</p>
      </div>

      <SyncCard />

      <div className="card">
        <h2>Daten</h2>
        <p className="note">Ohne Sync wird alles nur auf diesem Gerät gespeichert. Mach ab und zu eine Sicherung, besonders vor dem Löschen der App oder einem Handywechsel.</p>
        <div className="sheet-actions">
          <button className="sec" onClick={() => file.current?.click()}>Importieren</button>
          <button className="pri" onClick={doExport}>Als JSON exportieren</button>
        </div>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={e => { const f = e.target.files?.[0]; if (f) doImport(f); e.target.value = '' }} />
      </div>
    </div>
  )
}

function strG(g: G) { return { k: String(g.k), p: String(g.p), c: String(g.c), f: String(g.f) } }
