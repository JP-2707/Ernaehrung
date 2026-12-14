import type { Goals, Macros } from '../types'
import { r0 } from '../util'

export default function Summary({ t, g }: { t: Macros; g: Goals }) {
  const rows: [string, number, number, string][] = [
    ['Kalorien', t[0], g.k, 'kcal'], ['Eiweiß', t[1], g.p, 'g'], ['Kohlenhydrate', t[2], g.c, 'g'], ['Fett', t[3], g.f, 'g'],
  ]
  const rest = g.k - t[0]
  return (
    <div className="summary">
      <div className="kcal-big">
        <b>{r0(t[0])}</b><span> / {r0(g.k)} kcal</span>
        <small>{rest >= 0 ? `${r0(rest)} kcal übrig` : `${r0(-rest)} kcal über dem Ziel`}</small>
      </div>
      {rows.map(([n, v, go, u], i) => {
        const pct = go ? v / go * 100 : 0
        return (
          <div key={n} className={'bar-row' + (i === 0 ? ' main' : '')}>
            <div className="bar-txt"><span>{n}</span><span><b>{r0(v)}</b> / {r0(go)} {u}</span></div>
            <div className="bar" role="progressbar" aria-label={n} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
              <i className={pct > 105 ? 'over' : ''} style={{ width: Math.min(100, pct) + '%' }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}
