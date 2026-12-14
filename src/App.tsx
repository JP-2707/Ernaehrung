import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import Diary from './components/Diary'
import Foods from './components/Foods'
import Goals from './components/Goals'
import History from './components/History'
import { useStore } from './store'
import type { Food } from './types'
import { parseCode, type ImportItem } from './importcode'
import { today } from './util'

const Scanner = lazy(() => import('./components/Scanner'))

type Tab = 'heute' | 'scan' | 'foods' | 'ziele' | 'verlauf'
const TABS: [Tab, string, string][] = [
  ['heute', 'Tagebuch', '📖'], ['scan', 'Scannen', '▥'], ['foods', 'Lebensmittel', '🥕'], ['ziele', 'Ziele', '🎯'], ['verlauf', 'Verlauf', '📊'],
]
// Link von Claude: …/#add=Name~Gramm~kcal~E~K~F|…
const LINK_ITEMS: ImportItem[] | null = location.hash.startsWith('#add=') ? parseCode(location.hash) : null
if (location.hash.startsWith('#add=')) history.replaceState(null, '', location.pathname + location.search + '#heute')
const fromHash = (): Tab => { const h = location.hash.slice(1) as Tab; return TABS.some(t => t[0] === h) ? h : 'heute' }

export default function App() {
  const { ready, toastState, closeToast } = useStore()
  const [tab, setTabState] = useState<Tab>(fromHash)
  const [day, setDay] = useState(today)
  const [pending, setPending] = useState<Food | null>(null)
  const [prefill, setPrefill] = useState('')
  const [incoming, setIncoming] = useState<ImportItem[] | null>(LINK_ITEMS)
  const clearIncoming = useCallback(() => setIncoming(null), [])
  const { needRefresh: [needRefresh], offlineReady: [offlineReady, setOfflineReady], updateServiceWorker } = useRegisterSW()

  const setTab = useCallback((t: Tab) => { if (t !== tab) { location.hash = t; } setTabState(t); window.scrollTo(0, 0) }, [tab])
  useEffect(() => { const f = () => setTabState(fromHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  useEffect(() => { if (offlineReady) { const t = setTimeout(() => setOfflineReady(false), 4000); return () => clearTimeout(t) } }, [offlineReady, setOfflineReady])

  const use = useCallback((f: Food) => { setPending(f); setTab('heute') }, [setTab])
  const clearPending = useCallback(() => setPending(null), [])

  return (
    <>
      <header className="top"><h1>Ernährung</h1></header>
      <main className="wrap">
        {!ready ? <p className="note">Lade …</p> : <>
          {tab === 'heute' && <Diary day={day} setDay={setDay} pending={pending} clearPending={clearPending} incoming={incoming} clearIncoming={clearIncoming}
            go={(t, pre) => { if (pre) setPrefill(pre); setTab(t) }} />}
          {tab === 'scan' && <Suspense fallback={<p className="note">Lade Scanner …</p>}><Scanner onUse={use} /></Suspense>}
          {tab === 'foods' && <Foods prefill={prefill} onUse={use} />}
          {tab === 'ziele' && <Goals />}
          {tab === 'verlauf' && <History openDay={d => { setDay(d); setTab('heute') }} />}
        </>}
      </main>
      <nav className="tabs" aria-label="Bereiche">
        {TABS.map(([k, l, ic]) => (
          <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}><span aria-hidden="true">{ic}</span>{l}</button>
        ))}
      </nav>
      {toastState && (
        <div className="toast" role="status" key={toastState.id}>
          <span>{toastState.msg}</span>
          {toastState.undo && <button onClick={() => { toastState.undo!(); closeToast() }}>Rückgängig</button>}
        </div>
      )}
      {(needRefresh || offlineReady) && (
        <div className="toast top-toast" role="status">
          <span>{needRefresh ? 'Neue Version verfügbar.' : 'App ist jetzt offline nutzbar.'}</span>
          {needRefresh && <button onClick={() => updateServiceWorker(true)}>Aktualisieren</button>}
        </div>
      )}
    </>
  )
}
