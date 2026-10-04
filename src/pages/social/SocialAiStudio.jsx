import { useState } from 'react'
import Tabs from '../../components/common/Tabs.jsx'
import Badge from '../../components/common/Badge.jsx'
import { api, ApiError } from '../../api/client.js'
import { useApi } from '../../hooks/useApi.js'
import '../../components/common/Form.css'
import './social-ai.css'

const tabs = [
  { value: 'strategy', label: 'Strategy Maker' },
  { value: 'recommendations', label: 'AI Recommendations' },
  { value: 'engagement', label: 'Engagement Coach' },
  { value: 'captions', label: 'Captions & Hashtags' },
  { value: 'times', label: 'Best Times' },
  { value: 'formats', label: 'Format Performance' },
]

const FORMAT_OPTIONS = ['Single Image', 'Carousel', 'Reels']
const PRIORITY_TONE = { high: 'strong', medium: 'medium', low: 'neutral' }

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—'
}

/** Runs an AI request and tracks loading and error state for one panel. `onDone` runs after each call (e.g. to refresh token usage). */
function useAiRequest(onDone) {
  const [state, setState] = useState({ loading: false, error: '', result: null })

  async function run(fn) {
    setState({ loading: true, error: '', result: null })
    try {
      setState({ loading: false, error: '', result: await fn() })
    } catch (err) {
      setState({ loading: false, error: err instanceof ApiError ? err.message : 'Something went wrong.', result: null })
    } finally {
      onDone?.()
    }
  }

  return { ...state, run }
}

function Panel({ title, description, children }) {
  return (
    <section className="ai-panel">
      <div className="ai-panel__head">
        <h3>{title}</h3>
        {description && <p>{description}</p>}
      </div>
      {children}
    </section>
  )
}

function Busy({ children }) {
  return <p className="ai-panel__busy">{children}</p>
}

function ErrorText({ children }) {
  return children ? <p className="ai-panel__error" role="alert">{children}</p> : null
}

/* ---------------- 1. Strategy maker ---------------- */
function StrategyMaker({ onUsed }) {
  const request = useAiRequest(onUsed)
  const [form, setForm] = useState({ goal: '', audience: '', tone: '', months: 1 })
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))
  const plan = request.result

  return (
    <Panel title="Content strategy maker" description="Builds a plan from your posts, engagement and goals.">
      <form
        className="ai-form"
        onSubmit={(e) => {
          e.preventDefault()
          request.run(() => api('/social/ai/strategy', { method: 'POST', body: { ...form, months: Number(form.months) } }))
        }}
      >
        <div className="ai-form__grid">
          <label className="field">
            <span>Business goal</span>
            <input value={form.goal} onChange={(e) => set('goal', e.target.value)} placeholder="e.g. Generate 20 leads a month" />
          </label>
          <label className="field">
            <span>Target audience</span>
            <input value={form.audience} onChange={(e) => set('audience', e.target.value)} placeholder="e.g. Small business owners in Pune" />
          </label>
          <label className="field">
            <span>Tone of voice</span>
            <input value={form.tone} onChange={(e) => set('tone', e.target.value)} placeholder="e.g. Friendly and practical" />
          </label>
          <label className="field">
            <span>Plan length</span>
            <select value={form.months} onChange={(e) => set('months', e.target.value)}>
              <option value={1}>1 month</option>
              <option value={2}>2 months</option>
              <option value={3}>3 months</option>
            </select>
          </label>
        </div>
        <button type="submit" className="btn btn--primary" disabled={request.loading}>
          {request.loading ? 'Building strategy…' : 'Generate strategy'}
        </button>
      </form>

      <ErrorText>{request.error}</ErrorText>

      {plan && (
        <div className="ai-result">
          {plan.summary && <p className="ai-result__summary">{plan.summary}</p>}

          {plan.pillars?.length > 0 && (
            <>
              <h4>Content pillars</h4>
              <div className="ai-cards">
                {plan.pillars.map((pillar) => (
                  <article key={pillar.name} className="ai-card">
                    <h5>{pillar.name}</h5>
                    <p>{pillar.why}</p>
                    <ul>{(pillar.exampleIdeas ?? []).map((idea) => <li key={idea}>{idea}</li>)}</ul>
                  </article>
                ))}
              </div>
            </>
          )}

          {plan.postingPlan?.length > 0 && (
            <>
              <h4>Posting plan</h4>
              <table className="ai-table">
                <thead><tr><th>Week</th><th>Day</th><th>Format</th><th>Idea</th></tr></thead>
                <tbody>
                  {plan.postingPlan.map((row, i) => (
                    <tr key={i}><td>{row.week}</td><td>{row.day}</td><td>{row.format}</td><td>{row.idea}</td></tr>
                  ))}
                </tbody>
              </table>
            </>
          )}

          {plan.kpis?.length > 0 && (
            <>
              <h4>KPIs to track</h4>
              <div className="ai-cards">
                {plan.kpis.map((kpi) => (
                  <article key={kpi.name} className="ai-card">
                    <h5>{kpi.name}</h5>
                    <p><strong>Target:</strong> {kpi.target}</p>
                    <p>{kpi.why}</p>
                  </article>
                ))}
              </div>
            </>
          )}

          {plan.quickWins?.length > 0 && (
            <>
              <h4>Quick wins</h4>
              <ul className="ai-list">{plan.quickWins.map((w) => <li key={w}>{w}</li>)}</ul>
            </>
          )}
        </div>
      )}
    </Panel>
  )
}

/* ---------------- 2. AI recommendations ---------------- */
function Recommendations({ onUsed }) {
  const request = useAiRequest(onUsed)
  const items = request.result?.recommendations ?? []

  return (
    <Panel title="AI recommendations" description="What to change next, based on how your posts perform.">
      <button type="button" className="btn btn--primary" disabled={request.loading} onClick={() => request.run(() => api('/social/ai/recommendations'))}>
        {request.loading ? 'Analysing…' : 'Get recommendations'}
      </button>
      <ErrorText>{request.error}</ErrorText>
      {items.length > 0 && (
        <div className="ai-cards">
          {items.map((item) => (
            <article key={item.title} className="ai-card">
              <div className="ai-card__top">
                <h5>{item.title}</h5>
                <Badge tone={PRIORITY_TONE[item.priority] ?? 'neutral'}>{item.priority}</Badge>
              </div>
              <p>{item.detail}</p>
              {item.expectedImpact && <p className="ai-card__impact">Expected impact: {item.expectedImpact}</p>}
            </article>
          ))}
        </div>
      )}
    </Panel>
  )
}

/* ---------------- 3. Engagement coach (per post) ---------------- */
function EngagementCoach({ onUsed }) {
  const posts = useApi('/social/media?limit=50')
  const request = useAiRequest(onUsed)
  const [mediaId, setMediaId] = useState('')
  const result = request.result
  const list = posts.data ?? []

  return (
    <Panel title="Engagement coach" description="Pick a post. The coach looks at its images and suggests how to get more comments, saves and shares.">
      {list.length === 0 && !posts.loading && <p className="ai-panel__busy">Sync your Instagram posts first.</p>}
      {list.length > 0 && (
        <div className="ai-form">
          <div className="ai-post-picker">
            {list.slice(0, 24).map((post) => {
              const image = post.mediaType === 'VIDEO' ? post.thumbnailUrl : post.mediaUrl || post.thumbnailUrl
              return (
                <button
                  key={post.id}
                  type="button"
                  className={`ai-post-picker__item${mediaId === post.id ? ' is-selected' : ''}`}
                  onClick={() => setMediaId(post.id)}
                  aria-pressed={mediaId === post.id}
                >
                  {image ? <img src={image} alt="" /> : <span />}
                  <small>{formatDate(post.timestamp)} · {post.likes} likes</small>
                </button>
              )
            })}
          </div>
          <button
            type="button"
            className="btn btn--primary"
            disabled={!mediaId || request.loading}
            onClick={() => request.run(() => api('/social/ai/engagement', { method: 'POST', body: { mediaId } }))}
          >
            {request.loading ? 'Reading the post…' : 'Get engagement plan'}
          </button>
        </div>
      )}
      <ErrorText>{request.error}</ErrorText>

      {result && (
        <div className="ai-result">
          {result.readingOfPost && <p className="ai-result__summary">{result.readingOfPost}</p>}
          <div className="ai-cards">
            {result.hook && <article className="ai-card"><h5>Hook</h5><p>{result.hook}</p></article>}
            {result.callToAction && <article className="ai-card"><h5>Call to action</h5><p>{result.callToAction}</p></article>}
          </div>
          <ResultList title="How to reply to comments" items={result.commentReplyPlan} />
          <ResultList title="Story ideas" items={result.storyIdeas} />
          <ResultList title="Collab and repost ideas" items={result.collabOrRepostIdeas} />
          <ResultList title="Hashtags" items={result.hashtags} />
          <ResultList title="Improvements for next time" items={result.improvements} />
        </div>
      )}
    </Panel>
  )
}

function ResultList({ title, items }) {
  if (!items?.length) return null
  return (
    <>
      <h4>{title}</h4>
      <ul className="ai-list">{items.map((item) => <li key={item}>{item}</li>)}</ul>
    </>
  )
}

/* ---------------- 4. Captions & hashtags ---------------- */
function CaptionWriter({ onUsed }) {
  const request = useAiRequest(onUsed)
  const [form, setForm] = useState({ topic: '', format: 'Single Image', tone: 'friendly', count: 3 })
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))
  const captions = request.result?.captions ?? []

  return (
    <Panel title="Captions and hashtags" description="Writes caption options in your account's style.">
      <form
        className="ai-form"
        onSubmit={(e) => {
          e.preventDefault()
          request.run(() => api('/social/ai/captions', { method: 'POST', body: { ...form, count: Number(form.count) } }))
        }}
      >
        <div className="ai-form__grid">
          <label className="field field--wide">
            <span>What is the post about?</span>
            <input value={form.topic} onChange={(e) => set('topic', e.target.value)} placeholder="e.g. Our new bakery opening this Saturday" required />
          </label>
          <label className="field">
            <span>Format</span>
            <select value={form.format} onChange={(e) => set('format', e.target.value)}>
              {FORMAT_OPTIONS.map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Tone</span>
            <input value={form.tone} onChange={(e) => set('tone', e.target.value)} />
          </label>
          <label className="field">
            <span>Options</span>
            <select value={form.count} onChange={(e) => set('count', e.target.value)}>
              {[2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        </div>
        <button type="submit" className="btn btn--primary" disabled={request.loading}>
          {request.loading ? 'Writing…' : 'Write captions'}
        </button>
      </form>
      <ErrorText>{request.error}</ErrorText>
      {captions.length > 0 && (
        <div className="ai-cards">
          {captions.map((c, i) => (
            <article key={i} className="ai-card">
              <p className="ai-card__caption">{c.text}</p>
              {c.hashtags?.length > 0 && <p className="ai-card__tags">{c.hashtags.map((h) => (h.startsWith('#') ? h : `#${h}`)).join(' ')}</p>}
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => navigator.clipboard?.writeText([c.text, (c.hashtags ?? []).join(' ')].join('\n\n'))}
              >
                Copy
              </button>
            </article>
          ))}
        </div>
      )}
    </Panel>
  )
}

/* ---------------- 5 & 6. Insight panels (computed, no AI) ---------------- */
function InsightPanels({ mode }) {
  const { data, error, loading } = useApi('/social/insights')
  if (loading && !data) return <Busy>Loading insights…</Busy>
  if (error) return <ErrorText>{error.message}</ErrorText>
  if (!data || data.postCount === 0) return <Busy>No posts synced yet. Use Sync now on your account card.</Busy>

  if (mode === 'times') {
    return (
      <Panel title="Best times to post" description="When your posts earned the highest engagement rate (India time).">
        {data.bestTimes.length === 0 ? <Busy>Not enough data yet.</Busy> : (
          <table className="ai-table">
            <thead><tr><th>Day</th><th>Time</th><th>Posts</th><th>Avg. engagement</th></tr></thead>
            <tbody>
              {data.bestTimes.map((t) => (
                <tr key={`${t.day}-${t.time}`}><td>{t.day}</td><td>{t.time}</td><td>{t.posts}</td><td>{t.avgEngagementRate}%</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    )
  }

  return (
    <Panel title="Format performance" description="Which kind of post your audience engages with most.">
      <table className="ai-table">
        <thead><tr><th>Format</th><th>Posts</th><th>Avg. likes</th><th>Avg. comments</th><th>Avg. engagement</th></tr></thead>
        <tbody>
          {data.formats.map((f) => (
            <tr key={f.format}>
              <td>{f.format}</td><td>{f.posts}</td><td>{f.avgLikes}</td><td>{f.avgComments}</td><td>{f.avgEngagementRate}%</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="ai-cards">
        <article className="ai-card">
          <h5>Top performing posts</h5>
          <ul className="ai-list">{data.topPosts.map((p) => <li key={p.id}>{p.format} · {p.engagementRate}% · {p.caption || 'No caption'}</li>)}</ul>
        </article>
        <article className="ai-card">
          <h5>Lowest performing posts</h5>
          <ul className="ai-list">{data.lowPosts.map((p) => <li key={p.id}>{p.format} · {p.engagementRate}% · {p.caption || 'No caption'}</li>)}</ul>
        </article>
      </div>
    </Panel>
  )
}

/* ---------------- Token usage and remaining budget ---------------- */
function UsageCard({ usage }) {
  if (usage.loading && !usage.data) return null
  if (usage.error || !usage.data) return null
  const u = usage.data
  return (
    <section className="ai-usage">
      <div className="ai-usage__head">
        <div>
          <h3>AI tokens this month</h3>
          <p>{u.usedThisMonth.toLocaleString()} used of {u.monthlyBudget.toLocaleString()} · resets {formatDate(u.resetsOn)}</p>
        </div>
        <div className="ai-usage__remaining">
          <strong>{u.remaining.toLocaleString()}</strong>
          <span>tokens remaining</span>
        </div>
      </div>
      <div className="ai-usage__bar" aria-label={`${u.percentUsed}% used`}>
        <div style={{ width: `${Math.min(u.percentUsed, 100)}%` }} />
      </div>
      {u.byFeature.length > 0 && (
        <div className="ai-usage__features">
          {u.byFeature.map((f) => (
            <span key={f.feature}>
              {f.feature}: {f.tokens.toLocaleString()} tokens · {f.calls} call{f.calls === 1 ? '' : 's'}
            </span>
          ))}
        </div>
      )}
    </section>
  )
}

function SocialAiStudio() {
  const [tab, setTab] = useState('strategy')
  const status = useApi('/social/ai/status')
  const usage = useApi('/social/ai/usage')
  const aiReady = status.data?.configured
  const onUsed = usage.reload

  return (
    <div className="social-page__section ai-studio">
      {status.data && !aiReady && (
        <p className="ai-panel__error">The AI assistant is not configured on the server yet. Ask an admin to set OPENAI_API_KEY.</p>
      )}
      <UsageCard usage={usage} />
      <Tabs tabs={tabs} active={tab} onChange={setTab} />
      {tab === 'strategy' && <StrategyMaker onUsed={onUsed} />}
      {tab === 'recommendations' && <Recommendations onUsed={onUsed} />}
      {tab === 'engagement' && <EngagementCoach onUsed={onUsed} />}
      {tab === 'captions' && <CaptionWriter onUsed={onUsed} />}
      {tab === 'times' && <InsightPanels mode="times" />}
      {tab === 'formats' && <InsightPanels mode="formats" />}
    </div>
  )
}

export default SocialAiStudio
