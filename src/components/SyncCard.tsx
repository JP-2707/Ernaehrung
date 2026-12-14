import { useEffect, useState } from 'react'
import * as Sync from '../sync'
import { useStore } from '../store'

const TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=Ern%C3%A4hrung%20Sync'

export default function SyncCard() {
  const { runSync, toast } = useStore()
  const [st, setSt] = useState(Sync.getStatus())
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => Sync.onStatus(setSt), [])
  const conf = Sync.getConf()

  async function connect(e: React.FormEvent) {
    e.preventDefault(); setBusy(true)
    try { await Sync.connect(token); setToken(''); await runSync(); toast('Sync eingerichtet') }
    catch (err) { toast((err as Error).message) }
    finally { setBusy(false) }
  }

  const when = st.last ? new Date(st.last).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : 'noch nie'
  return (
    <div className="card">
      <h2>Geräte synchronisieren</h2>
      {!conf ? (
        <form onSubmit={connect}>
          <p className="note">Damit Handy und Laptop denselben Stand haben, speichert die App eine Kopie in einem privaten Gist in deinem GitHub-Konto. Kostenlos, nur du hast Zugriff.</p>
          <ol className="note steps">
            <li><a href={TOKEN_URL} target="_blank" rel="noreferrer">Token bei GitHub erstellen</a> (Häkchen bei „gist“ ist schon gesetzt). Bei „Expiration“ am besten „No expiration“ wählen, unten auf „Generate token“ tippen.</li>
            <li>Den Token (beginnt mit <code>ghp_</code>) kopieren und hier einfügen. Auf jedem Gerät denselben Token verwenden.</li>
          </ol>
          <label>GitHub-Token<input value={token} onChange={e => setToken(e.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="ghp_…" /></label>
          <button className="pri" disabled={busy || token.trim().length < 20}>{busy ? 'Verbinde …' : 'Verbinden'}</button>
        </form>
      ) : (
        <>
          <p className="sync-state">
            {st.state === 'busy' ? 'Synchronisiere …' : st.state === 'error' ? '⚠ ' + st.msg : '✓ Verbunden' + (conf.login ? ' mit ' + conf.login : '')}
            <br /><small>Zuletzt synchronisiert: {when}{st.state === 'idle' && st.msg ? ' · ' + st.msg : ''}</small>
          </p>
          <p className="note">Änderungen werden automatisch übertragen, sobald Internet da ist. Gibt es an zwei Geräten Änderungen am selben Tag, gilt die neuere.</p>
          <div className="sheet-actions">
            <button className="sec" onClick={() => { if (confirm('Sync auf diesem Gerät beenden? Deine Daten bleiben hier und im Gist erhalten.')) Sync.disconnect() }}>Trennen</button>
            <button className="pri" onClick={() => runSync()} disabled={st.state === 'busy'}>Jetzt synchronisieren</button>
          </div>
        </>
      )}
    </div>
  )
}
