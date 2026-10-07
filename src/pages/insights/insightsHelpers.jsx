import { Link } from 'react-router-dom'

export function fmtNum(n) {
  if (n === null || n === undefined) return '—'
  return Math.round(n).toLocaleString('en-IN')
}

export function fmtDecimal(n, digits = 1) {
  if (n === null || n === undefined) return '—'
  return Number(n).toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

/** `alreadyPercent`: true when the backend already multiplied by 100 (e.g. GSC's ctr); false for a raw 0-1 ratio (e.g. GA4's bounceRate). */
export function fmtPercent(n, alreadyPercent = true) {
  if (n === null || n === undefined) return '—'
  const v = alreadyPercent ? n : n * 100
  return `${fmtDecimal(v, 1)}%`
}

export function fmtSeconds(s) {
  if (s === null || s === undefined) return '—'
  const total = Math.round(s)
  const m = Math.floor(total / 60)
  const sec = total % 60
  return `${m}:${String(sec).padStart(2, '0')}`
}

export function fmtMs(ms) {
  if (ms === null || ms === undefined) return '—'
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${Math.round(ms)} ms`
}

export function fmtDate(value, opts = { day: 'numeric', month: 'short' }) {
  return value ? new Date(value).toLocaleDateString('en-IN', opts) : '—'
}

export function fmtDateTime(value) {
  return value ? new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'
}

export function Change({ pct }) {
  if (pct === null || pct === undefined) return <span className="insights-change insights-change--flat">—</span>
  const up = pct >= 0
  return (
    <span className={`insights-change ${up ? 'is-up' : 'is-down'}`}>
      {up ? '▲' : '▼'} {Math.abs(pct)}%
    </span>
  )
}

export function ScoreBadge({ score }) {
  if (score === null || score === undefined) return <span className="insights-score insights-score--none">—</span>
  const tone = score >= 90 ? 'good' : score >= 50 ? 'ok' : 'bad'
  return <span className={`insights-score insights-score--${tone}`}>{score}</span>
}

export function StatTile({ label, value, change }) {
  return (
    <div className="insights-tile">
      <p className="insights-tile__label">{label}</p>
      <p className="insights-tile__value">{value}</p>
      {change !== undefined && (
        <p className="insights-tile__change"><Change pct={change} /></p>
      )}
    </div>
  )
}

export function DaysTabs({ value, onChange, options = [7, 28, 90] }) {
  return (
    <div className="insights-days">
      {options.map((d) => (
        <button key={d} type="button" className={`insights-days__btn${value === d ? ' is-active' : ''}`} onClick={() => onChange(d)}>
          {d}d
        </button>
      ))}
    </div>
  )
}

/** Shows loading / not-configured / empty consistently, and the data to `children` once it's ready. */
export function DataGate({ loading, error, data, empty, hideSetupLink, children }) {
  if (loading && data == null) return <p className="insights-note">Loading…</p>
  if (error) {
    return (
      <div className="insights-setup">
        <p>{error.message}</p>
        {!hideSetupLink && (
          <Link to="/insights/integrations" className="btn btn--secondary btn--sm">Set up in Integrations</Link>
        )}
      </div>
    )
  }
  const isEmptyArray = Array.isArray(data) && data.length === 0
  const isEmptyObject = data && typeof data === 'object' && !Array.isArray(data) && Object.keys(data).length === 0
  if (data == null || isEmptyArray || isEmptyObject) return <p className="insights-note">{empty || 'No data yet.'}</p>
  return children(data)
}

export function Section({ title, subtitle, actions, children }) {
  return (
    <section className="insights-section">
      {(title || actions) && (
        <div className="insights-section__head">
          <div>
            {title && <h3>{title}</h3>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}
