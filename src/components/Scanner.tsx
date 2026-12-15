import { useEffect, useRef, useState } from 'react'
import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser'
import { BarcodeFormat, DecodeHintType } from '@zxing/library'
import { useStore } from '../store'
import type { Food } from '../types'
import { r0, uid } from '../util'

interface Draft { barcode: string; n: string; k: string; p: string; c: string; f: string; pn: string; pg: string }

const num = (s: string) => { const n = parseFloat(String(s).replace(',', '.')); return isFinite(n) && n >= 0 ? n : 0 }
const fmt = (n: unknown) => typeof n === 'number' && isFinite(n) ? String(Math.round(n * 10) / 10).replace('.', ',') : ''

async function lookup(code: string): Promise<Draft | null> {
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_de,brands,nutriments,serving_quantity,serving_size`
  const r = await fetch(url)
  if (!r.ok && r.status !== 404) throw new Error('HTTP ' + r.status)
  const j = await r.json()
  if (j.status !== 1 || !j.product) return null
  const p = j.product, nu = p.nutriments ?? {}
  let kcal = nu['energy-kcal_100g']
  if (kcal == null && nu['energy_100g'] != null) kcal = nu['energy_100g'] / 4.184
  const name = [p.product_name_de || p.product_name, p.brands?.split(',')[0]].filter(Boolean).join(' – ')
  const sq = +p.serving_quantity
  return {
    barcode: code, n: name || 'Produkt ' + code, k: fmt(kcal), p: fmt(nu.proteins_100g), c: fmt(nu.carbohydrates_100g), f: fmt(nu.fat_100g),
    pn: sq > 0 ? 'Portion' : '', pg: sq > 0 ? fmt(sq) : '',
  }
}

export default function Scanner({ onUse }: { onUse: (f: Food) => void }) {
  const { allFoods, upsertFood, toast } = useStore()
  const video = useRef<HTMLVideoElement>(null)
  const controls = useRef<IScannerControls | null>(null)
  const [scanning, setScanning] = useState(false)
  const [status, setStatus] = useState('')
  const [manual, setManual] = useState('')
  const [draft, setDraft] = useState<Draft | null>(null)

  const stop = () => { controls.current?.stop(); controls.current = null; setScanning(false) }
  useEffect(() => stop, [])

  async function handle(code: string) {
    stop()
    code = code.trim()
    if (!/^\d{6,14}$/.test(code)) { setStatus('Das sieht nicht wie ein Barcode aus.'); return }
    const known = allFoods.find(f => f.barcode === code)
    if (known) { setStatus(''); toast(known.n + ' ist schon gespeichert'); onUse(known); return }
    if (!navigator.onLine) { setStatus('Du bist offline. Für neue Produkte braucht die App kurz Internet. Du kannst die Werte auch selbst eintragen.'); setDraft({ barcode: code, n: '', k: '', p: '', c: '', f: '', pn: '', pg: '' }); return }
    setStatus('Suche Produkt ' + code + ' …')
    try {
      const d = await lookup(code)
      if (d) { setDraft(d); setStatus(d.k ? 'Gefunden. Prüfe die Werte und speichere das Produkt.' : 'Gefunden, aber ohne vollständige Nährwerte. Bitte von der Packung ergänzen.') }
      else { setDraft({ barcode: code, n: '', k: '', p: '', c: '', f: '', pn: '', pg: '' }); setStatus('Produkt nicht in Open Food Facts gefunden. Trag die Werte von der Packung ein.') }
    } catch {
      setDraft({ barcode: code, n: '', k: '', p: '', c: '', f: '', pn: '', pg: '' })
      setStatus('Open Food Facts ist gerade nicht erreichbar. Du kannst die Werte selbst eintragen.')
    }
  }

  async function start() {
    setDraft(null); setStatus('')
    if (!navigator.mediaDevices?.getUserMedia) { setStatus('Die Kamera ist hier nicht verfügbar. Die App braucht HTTPS (oder localhost). Gib den Code unten von Hand ein.'); return }
    const hints = new Map()
    hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E, BarcodeFormat.CODE_128])
    const reader = new BrowserMultiFormatReader(hints)
    try {
      setScanning(true)
      controls.current = await reader.decodeFromConstraints({ video: { facingMode: { ideal: 'environment' } } }, video.current!, res => {
        if (res) { navigator.vibrate?.(80); handle(res.getText()) }
      })
    } catch (e) {
      setScanning(false)
      setStatus((e as Error)?.name === 'NotAllowedError' ? 'Kamerazugriff wurde verweigert. Erlaube ihn in den Browser-Einstellungen.' : 'Kamera konnte nicht gestartet werden.')
    }
  }

  function save(andUse: boolean) {
    if (!draft) return
    if (!draft.n.trim() || !draft.k) { setStatus('Bitte mindestens Name und Kalorien angeben.'); return }
    const f: Food = { id: uid('c'), n: draft.n.trim(), v: [num(draft.k), num(draft.p), num(draft.c), num(draft.f)], barcode: draft.barcode }
    if (draft.pn.trim() && num(draft.pg) > 0) { f.pn = draft.pn.trim(); f.pg = num(draft.pg) }
    upsertFood(f); setDraft(null); setStatus(''); toast(f.n + ' gespeichert')
    if (andUse) onUse(f)
  }

  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement>) => setDraft(d => d && { ...d, [k]: e.target.value })

  return (
    <div className="stack">
      <h2>Barcode scannen</h2>
      <div className={'cam' + (scanning ? ' on' : '')}>
        <video ref={video} muted playsInline />
        {scanning && <div className="aim" />}
        {!scanning && <button className="pri" onClick={start}>Kamera starten</button>}
      </div>
      {scanning && <button className="sec wide" onClick={stop}>Abbrechen</button>}
      <form className="search-row" onSubmit={e => { e.preventDefault(); handle(manual) }}>
        <input inputMode="numeric" placeholder="Barcode von Hand eingeben" value={manual} onChange={e => setManual(e.target.value)} aria-label="Barcode" />
        <button className="sec">Suchen</button>
      </form>
      {status && <p className="status" role="status">{status}</p>}
      {draft && (
        <form className="card" onSubmit={e => { e.preventDefault(); save(true) }}>
          <label>Name<input value={draft.n} onChange={set('n')} required maxLength={100} /></label>
          <p className="note">Nährwerte pro 100 g · Barcode {draft.barcode}</p>
          <div className="row2">
            <label>Kalorien (kcal)<input inputMode="decimal" value={draft.k} onChange={set('k')} required /></label>
            <label>Eiweiß (g)<input inputMode="decimal" value={draft.p} onChange={set('p')} /></label>
            <label>Kohlenhydrate (g)<input inputMode="decimal" value={draft.c} onChange={set('c')} /></label>
            <label>Fett (g)<input inputMode="decimal" value={draft.f} onChange={set('f')} /></label>
            <label>Portion (optional)<input value={draft.pn} onChange={set('pn')} placeholder="z. B. Riegel" /></label>
            <label>Portion in g<input inputMode="decimal" value={draft.pg} onChange={set('pg')} /></label>
          </div>
          {draft.k && <p className="note">{r0(num(draft.k))} kcal pro 100 g</p>}
          <div className="sheet-actions">
            <button type="button" className="sec" onClick={() => save(false)}>Nur speichern</button>
            <button className="pri">Speichern und eintragen</button>
          </div>
        </form>
      )}
      <p className="note">Daten von <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">Open Food Facts</a> (ODbL). Werte können fehlerhaft sein, kurz mit der Packung vergleichen.</p>
    </div>
  )
}
