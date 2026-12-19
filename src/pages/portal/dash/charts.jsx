import { compact } from './data'

/** Progress ring: `value` of `total`. */
export function Ring({ value, total, color, caption }) {
  const R = 38
  const C = 2 * Math.PI * R
  const share = total > 0 ? Math.min(1, value / total) : 0
  return (
    <svg className="ds-ring" viewBox="0 0 92 92" role="img" aria-label={`${caption}: ${value} of ${total}`}>
      <circle cx="46" cy="46" r={R} fill="none" stroke={color} strokeOpacity="0.15" strokeWidth="7" />
      {share > 0 && (
        <circle cx="46" cy="46" r={R} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${share * C} ${C}`} transform="rotate(-90 46 46)" />
      )}
      <text x="46" y="42" textAnchor="middle" className="ds-ring-cap">{caption}</text>
      <text x="46" y="60" textAnchor="middle" className="ds-ring-n">{compact(value)}</text>
    </svg>
  )
}

function niceMax(v, whole) {
  if (v <= 0) return 4
  if (whole && v <= 4) return 4
  const p = 10 ** Math.floor(Math.log10(v / 4))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s * 4 >= v && (!whole || Number.isInteger(s)))
  return (step || 10 * p) * 4
}

function TableView({ head, rows }) {
  return (
    <details className="ds-tableview">
      <summary>View as table</summary>
      <div className="pt-table-wrap">
        <table className="pt-table">
          <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </details>
  )
}

/** Column chart for one series. data: [{ key, label, title?, value }] */
export function Columns({ data, color, name, format = compact, height = 220, whole = true, labels = 12 }) {
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)), whole)
  const ticks = [4, 3, 2, 1, 0].map((i) => (max / 4) * i)
  const every = Math.ceil(data.length / labels)
  const empty = data.every((d) => !d.value)
  return (
    <figure className="ds-chart" aria-label={name}>
      <div className="ds-plot" style={{ height }}>
        <div className="ds-yaxis" aria-hidden="true">{ticks.map((t) => <span key={t}>{compact(t)}</span>)}</div>
        <div className="ds-area">
          <div className="ds-gridlines" aria-hidden="true">{ticks.map((t) => <i key={t} />)}</div>
          {empty && <p className="ds-nodata">No data for this period yet</p>}
          <div className="ds-cols">
            {data.map((d, i) => (
              <div key={d.key} className={`ds-col${i < 2 ? ' first' : i > data.length - 3 ? ' last' : ''}`} tabIndex={0} role="img" aria-label={`${d.title || d.label}: ${format(d.value)}`}>
                <b style={{ height: `${(d.value / max) * 100}%`, background: color }} />
                <span className="ds-tip" style={{ bottom: `calc(${(d.value / max) * 100}% + 8px)` }}><strong>{format(d.value)}</strong>{d.title || d.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="ds-xaxis" aria-hidden="true">{data.map((d, i) => <span key={d.key}>{i % every === 0 ? d.label : ''}</span>)}</div>
      <TableView head={['Period', name]} rows={data.map((d) => [d.title || d.label, format(d.value)])} />
    </figure>
  )
}

/** Share of a whole, up to five parts. data: [{ name, value, color }] */
export function Donut({ data, total, caption, format = compact }) {
  const R = 60
  const C = 2 * Math.PI * R
  const all = data.reduce((t, d) => t + d.value, 0)
  if (!all) return <p className="pt-muted ds-empty">Nothing to show yet.</p>
  const starts = data.map((_, i) => data.slice(0, i).reduce((t, x) => t + x.value, 0))
  return (
    <div className="ds-donut">
      <svg viewBox="0 0 150 150" role="img" aria-label={`${caption}: ${data.map((d) => `${d.name} ${format(d.value)}`).join(', ')}`}>
        {data.map((d, i) => {
          const len = (d.value / all) * C
          return (
            <circle key={d.name} cx="75" cy="75" r={R} fill="none" stroke={d.color} strokeWidth="20" strokeDasharray={`${Math.max(1, len - (data.length > 1 ? 2 : 0))} ${C}`} strokeDashoffset={-(starts[i] / all) * C} transform="rotate(-90 75 75)">
              <title>{`${d.name}: ${format(d.value)} (${Math.round((d.value / all) * 100)}%)`}</title>
            </circle>
          )
        })}
        <text x="75" y="76" textAnchor="middle" className="ds-donut-n">{total ?? format(all)}</text>
        <text x="75" y="92" textAnchor="middle" className="ds-ring-cap">{caption}</text>
      </svg>
      <ul>
        {data.map((d) => (
          <li key={d.name}><i style={{ background: d.color }} /><span>{d.name}</span><b>{format(d.value)}</b></li>
        ))}
      </ul>
    </div>
  )
}
