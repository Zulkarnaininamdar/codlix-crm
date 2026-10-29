export const CATEGORY_TONE = { 'High priority': 'strong', 'Medium priority': 'medium', 'Low priority': 'neutral' }
export const CONFIDENCE_TONE = { high: 'dark', medium: 'soft', low: 'outline' }

export function scoreColor(score) {
  if (score >= 70) return '#1baf7a'
  if (score >= 40) return '#eda100'
  return '#dc4b4b'
}

export function fmtDate(value) {
  return value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
}

export function fmtDateTime(value) {
  return value ? new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—'
}

/** A compact score pill: a small colored bar plus the number, used in tables and detail headers. */
export function ScorePill({ score }) {
  const color = scoreColor(score ?? 0)
  return (
    <span className="leadfinder-score" style={{ color }}>
      <span className="leadfinder-score__bar">
        <span className="leadfinder-score__bar-fill" style={{ width: `${Math.min(100, score ?? 0)}%`, background: color }} />
      </span>
      {score ?? 0}
    </span>
  )
}
