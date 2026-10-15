import { useState } from 'react'
import Badge from '../../components/common/Badge.jsx'
import { api, ApiError } from '../../api/client.js'
import { useApi } from '../../hooks/useApi.js'
import { RefreshIcon } from '../../components/icons/Icons.jsx'
import './social-ai.css'

const PRIORITY_TONE = { high: 'strong', medium: 'medium', low: 'neutral' }
const PRIORITY_RANK = { high: 0, medium: 1, low: 2 }

function sortByPriority(items) {
  return [...items].sort((a, b) => (PRIORITY_RANK[a.priority] ?? 3) - (PRIORITY_RANK[b.priority] ?? 3))
}

function formatTimestamp(value) {
  if (!value) return null
  return new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
}

function SocialRecommendations() {
  const { data, error, loading, reload } = useApi('/social/ai/recommendations')
  const [refreshing, setRefreshing] = useState(false)
  const [refreshError, setRefreshError] = useState('')

  const items = sortByPriority(data?.recommendations ?? [])
  const generatedAt = formatTimestamp(data?.generatedAt)

  async function refresh() {
    setRefreshing(true)
    setRefreshError('')
    try {
      await api('/social/ai/recommendations/refresh', { method: 'POST' })
      await reload()
    } catch (err) {
      setRefreshError(err instanceof ApiError ? err.message : 'Could not refresh recommendations.')
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <div className="social-page__section">
      <div className="social-page__planner-head">
        <div>
          <h2>AI Recommendations</h2>
          <p>
            What to change next, based on how your posts perform.
            {generatedAt && !loading && <> Last refreshed {generatedAt}.</>}
          </p>
        </div>
        <button type="button" className="btn btn--primary" onClick={refresh} disabled={refreshing}>
          <RefreshIcon /> {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {refreshError && <p className="field__error">{refreshError}</p>}

      {loading && !data ? (
        <p className="social-page__empty">Loading recommendations…</p>
      ) : error ? (
        <p className="social-page__empty">Could not load recommendations. {error instanceof ApiError ? error.message : ''}</p>
      ) : items.length > 0 ? (
        <div className="ai-cards">
          {items.map((item, i) => (
            <article key={item.title ?? i} className="ai-card">
              <div className="ai-card__top">
                <h5>{item.title}</h5>
                <Badge tone={PRIORITY_TONE[item.priority] ?? 'neutral'}>{item.priority ?? 'medium'}</Badge>
              </div>
              <p>{item.detail}</p>
              {item.expectedImpact && <p className="ai-card__impact">Expected impact: {item.expectedImpact}</p>}
            </article>
          ))}
        </div>
      ) : (
        <p className="social-page__empty">No recommendations yet. Click Refresh to generate the first set.</p>
      )}
    </div>
  )
}

export default SocialRecommendations
