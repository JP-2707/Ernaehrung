import { useState } from 'react'
import { useStore } from '../store'
import { addDays, dayName, parseDay, r0, today, total } from '../util'

export default function History({ openDay }: { openDay: (d: string) => void }) {
  const { days, settings } = useStore()
  const g = settings.goals
  const end = today()
  const T = Array.from({ length: 14 }, (_, i) => { const d = addDays(end, i - 13), es = days[d] ?? []; return { d, t: total(es), n: es.length } })
  const l7 = T.slice(7).filter(x => x.n), logged = T.filter(x => x.n)
  const avg = (i: number) => l7.length ? l7.reduce((s, x) => s + x.t[i], 0) / l7.length : 0
  const inGoal = logged.filter(x => Math.abs(x.t[0] - g.k) <= g.k * 0.1).length
  const [hover, setHover] = useState<number | null>(null)

  // Diagramm
  const W = 400, H = 220, padL = 34, padB = 24, padT = 16
  const max = Math.max(g.k * 1.25, ...T.map(x => x.t[0])) || 1
  const nice = Math.ceil(max / 500) * 500
  const y = (v: number) => padT + (H - padT - padB) * (1 - v / nice)
  const bw = (W - padL) / 14
  const ticks = Array.from({ length: nice / 500 + 1 }, (_, i) => i * 500).filter((_, i, a) => a.length <= 7 || i % 2 === 0)

  const p = avg(1) * 4, c = avg(2) * 4, f = avg(3) * 9, s = p + c + f
  const h = hover != null ? T[hover] : null

  return (
    <div className="stack">
      <h2>Verlauf</h2>
      <div className="tiles">
        <div className="tile"><b>{r0(avg(0))}<small> kcal</small></b><span>Ø Kalorien (7 Tage)</span></div>
        <div className="tile"><b>{r0(avg(1))}<small> g</small></b><span>Ø Eiweiß (7 Tage)</span></div>
        <div className="tile"><b>{r0(avg(2))}<small> g</small></b><span>Ø Kohlenhydrate (7 Tage)</span></div>
        <div className="tile"><b>{r0(avg(3))}<small> g</small></b><span>Ø Fett (7 Tage)</span></div>
        <div className="tile"><b>{inGoal}<small> von {logged.length}</small></b><span>Tage im Zielbereich (±10 %)</span></div>
        <div className="tile"><b>{logged.length}<small> von 14</small></b><span>Tage eingetragen</span></div>
      </div>
      <p className="note">Durchschnitte nur über Tage mit Einträgen.</p>

      <div className="card chart">
        <h3>Kalorien, letzte 14 Tage</h3>
        <div className="tip" aria-live="polite">{h ? <><b>{dayName(h.d)}</b>: {h.n ? r0(h.t[0]) + ' kcal' : 'keine Einträge'} {h.n ? `(Ziel ${r0(g.k)})` : ''}</> : <span className="note">Tippe auf einen Balken für Details, doppelt tippen öffnet den Tag.</span>}</div>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Balkendiagramm der Kalorien der letzten 14 Tage mit Ziellinie">
          {ticks.map(t => <g key={t}><line x1={padL} x2={W} y1={y(t)} y2={y(t)} className="grid" /><text x={padL - 6} y={y(t) + 4} className="axis" textAnchor="end">{t ? (t / 1000).toLocaleString('de-DE') + 'k' : '0'}</text></g>)}
          {T.map((x, i) => {
            const v = x.t[0], top = y(v), bx = padL + i * bw + 3, wdt = bw - 6
            const over = v > g.k * 1.1
            const hgt = Math.max(0, y(0) - top)
            return (
              <g key={x.d} onClick={() => setHover(i)} onDoubleClick={() => openDay(x.d)} onMouseEnter={() => setHover(i)} style={{ cursor: 'pointer' }}>
                <rect x={padL + i * bw} y={padT} width={bw} height={H - padT - padB} fill="transparent" />
                {hgt > 0 && <path className={'barm' + (over ? ' over' : '') + (hover === i ? ' hl' : '')}
                  d={`M${bx},${y(0)} V${top + Math.min(4, hgt)} q0,-4 4,-4 h${wdt - 8} q4,0 4,4 V${y(0)} Z`} />}
                <text x={padL + i * bw + bw / 2} y={H - 8} className={'axis' + (x.d === end ? ' today' : '')} textAnchor="middle">{parseDay(x.d).getDate()}.</text>
              </g>
            )
          })}
          <line x1={padL} x2={W} y1={y(g.k)} y2={y(g.k)} className="goal" />
          <text x={W - 4} y={y(g.k) - 6} className="axis goal-l" textAnchor="end">Ziel {r0(g.k)}</text>
        </svg>
        {h && <button className="sec wide" onClick={() => openDay(h.d)}>{dayName(h.d)} im Tagebuch öffnen</button>}
        <details><summary>Als Tabelle</summary>
          <table><thead><tr><th>Tag</th><th>kcal</th><th>E</th><th>K</th><th>F</th></tr></thead>
            <tbody>{[...T].reverse().map(x => <tr key={x.d} onClick={() => openDay(x.d)}><td>{dayName(x.d)}</td><td>{x.n ? r0(x.t[0]) : '–'}</td><td>{x.n ? r0(x.t[1]) : '–'}</td><td>{x.n ? r0(x.t[2]) : '–'}</td><td>{x.n ? r0(x.t[3]) : '–'}</td></tr>)}</tbody>
          </table>
        </details>
      </div>

      <div className="card">
        <h3>Makro-Verteilung (Ø 7 Tage, nach Kalorien)</h3>
        {s ? <>
          <div className="split">
            <i style={{ width: p / s * 100 + '%', background: 'var(--pc)' }} />
            <i style={{ width: c / s * 100 + '%', background: 'var(--cc)' }} />
            <i style={{ width: f / s * 100 + '%', background: 'var(--fc)' }} />
          </div>
          <div className="leg">
            <span style={{ ['--k' as string]: 'var(--pc)' }}>Eiweiß {r0(p / s * 100)} %</span>
            <span style={{ ['--k' as string]: 'var(--cc)' }}>Kohlenhydrate {r0(c / s * 100)} %</span>
            <span style={{ ['--k' as string]: 'var(--fc)' }}>Fett {r0(f / s * 100)} %</span>
          </div>
          {g.k > 0 && <p className="note">Dein Ziel: Eiweiß {r0(g.p * 4 / g.k * 100)} % · Kohlenhydrate {r0(g.c * 4 / g.k * 100)} % · Fett {r0(g.f * 9 / g.k * 100)} %</p>}
        </> : <p className="note">Noch keine Einträge in den letzten 7 Tagen.</p>}
      </div>
    </div>
  )
}
