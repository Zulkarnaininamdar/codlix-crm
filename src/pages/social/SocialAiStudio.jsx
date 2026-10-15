import { useState } from 'react'
import Tabs from '../../components/common/Tabs.jsx'
import Badge from '../../components/common/Badge.jsx'
import { useConfirm } from '../../components/common/ConfirmProvider.jsx'
import { api, ApiError } from '../../api/client.js'
import { useApi } from '../../hooks/useApi.js'
import '../../components/common/Form.css'
import './social-ai.css'

const tabs = [
  { value: 'strategy', label: 'Strategy Maker' },
  { value: 'engagement', label: 'Engagement Coach' },
  { value: 'captions', label: 'Captions & Hashtags' },
  { value: 'times', label: 'Best Times' },
  { value: 'formats', label: 'Format Performance' },
]

const FORMAT_OPTIONS = ['Single Image', 'Carousel', 'Reels']

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—'
}

/** Runs an AI request and tracks loading and error state for one panel. */
function useAiRequest() {
  const [state, setState] = useState({ loading: false, error: '', result: null })

  async function run(fn) {
    setState({ loading: true, error: '', result: null })
    try {
      setState({ loading: false, error: '', result: await fn() })
    } catch (err) {
      setState({ loading: false, error: err instanceof ApiError ? err.message : 'Something went wrong.', result: null })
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
function StrategyMaker() {
  const request = useAiRequest()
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

/* ---------------- 2. Engagement coach (per post) ---------------- */
function EngagementCoach() {
  const posts = useApi('/social/media?limit=50')
  const request = useAiRequest()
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
function CaptionWriter() {
  const request = useAiRequest()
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

/* ---------------- 5. Best times to post (real numbers + AI reasoning) ---------------- */
function formatGeneratedAt(value) {
  return value ? new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : null
}

function BestTimesPanel() {
  const insights = useApi('/social/insights')
  const ai = useApi('/social/ai/best-times')
  const [refreshing, setRefreshing] = useState(false)
  const [refreshError, setRefreshError] = useState('')

  async function refresh() {
    setRefreshing(true)
    setRefreshError('')
    try {
      await api('/social/ai/best-times/refresh', { method: 'POST' })
      await ai.reload()
    } catch (err) {
      setRefreshError(err instanceof ApiError ? err.message : 'Could not refresh the AI analysis.')
    } finally {
      setRefreshing(false)
    }
  }

  if (insights.loading && !insights.data) return <Busy>Loading insights…</Busy>
  if (insights.error) return <ErrorText>{insights.error.message}</ErrorText>
  if (!insights.data || insights.data.postCount === 0) return <Busy>No posts synced yet. Use Sync now on your account card.</Busy>

  const bestTimes = insights.data.bestTimes
  const reasonByKey = new Map((ai.data?.slots ?? []).map((s) => [`${s.day}-${s.time}`, s.reason]))
  const generatedAt = formatGeneratedAt(ai.data?.generatedAt)

  return (
    <Panel title="Best times to post" description="When your posts earned the highest engagement rate (India time).">
      {bestTimes.length === 0 ? <Busy>Not enough data yet.</Busy> : (
        <>
          <table className="ai-table">
            <thead><tr><th>Day</th><th>Time</th><th>Posts</th><th>Avg. engagement</th></tr></thead>
            <tbody>
              {bestTimes.map((t) => (
                <tr key={`${t.day}-${t.time}`}><td>{t.day}</td><td>{t.time}</td><td>{t.posts}</td><td>{t.avgEngagementRate}%</td></tr>
              ))}
            </tbody>
          </table>

          <div className="ai-result">
            <div className="social-page__planner-head">
              <h4>AI analysis{generatedAt ? ` · updated ${generatedAt}` : ''}</h4>
              <button type="button" className="btn btn--ghost btn--sm" onClick={refresh} disabled={refreshing}>
                {refreshing ? 'Analysing…' : 'Refresh AI analysis'}
              </button>
            </div>
            <ErrorText>{refreshError}</ErrorText>
            {ai.data?.summary && <p className="ai-result__summary">{ai.data.summary}</p>}
            {ai.data?.slots?.length > 0 ? (
              <ul className="ai-list">
                {bestTimes.map((t) => (
                  <li key={`${t.day}-${t.time}`}>
                    <strong>{t.day} at {t.time}:</strong> {reasonByKey.get(`${t.day}-${t.time}`) || 'Refresh to get a reason for this slot.'}
                  </li>
                ))}
              </ul>
            ) : (
              <Busy>Click "Refresh AI analysis" to get the reasoning behind these numbers.</Busy>
            )}
          </div>
        </>
      )}
    </Panel>
  )
}

/* ---------------- 6. Format performance (computed, no AI) ---------------- */
function FormatPerformancePanel() {
  const { data, error, loading } = useApi('/social/insights')
  if (loading && !data) return <Busy>Loading insights…</Busy>
  if (error) return <ErrorText>{error.message}</ErrorText>
  if (!data || data.postCount === 0) return <Busy>No posts synced yet. Use Sync now on your account card.</Busy>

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

const AI_SECRET_LABELS = {
  OPENAI_API_KEY: 'OpenAI API Key',
  OPENAI_TEXT_MODEL: 'OpenAI Model',
}

/** One saved key (OPENAI_API_KEY or OPENAI_TEXT_MODEL): shows status and lets the user set/replace/remove it. */
function AiKeyRow({ secret, onChanged }) {
  const [value, setValue] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const confirm = useConfirm()

  async function save(e) {
    e.preventDefault()
    if (!value.trim()) {
      setError('Enter a value first.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await api(`/secrets/${encodeURIComponent(secret.name)}`, { method: 'PUT', body: { value } })
      setValue('')
      onChanged()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!(await confirm({
      title: `Remove ${AI_SECRET_LABELS[secret.name] || secret.name}?`,
      message: 'The AI assistant will stop working until a new value is set.',
      confirmLabel: 'Remove',
      tone: 'danger',
    }))) return
    setSaving(true)
    setError('')
    try {
      await api(`/secrets/${encodeURIComponent(secret.name)}`, { method: 'DELETE' })
      onChanged()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not remove.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="ai-settings__row">
      <div className="ai-settings__head">
        <div>
          <h5>{AI_SECRET_LABELS[secret.name] || secret.name}</h5>
          <p>{secret.description}</p>
        </div>
        <Badge tone={secret.isSet ? 'dark' : 'outline'}>{secret.isSet ? 'Set' : 'Not set'}</Badge>
      </div>
      {secret.isSet && (
        <p className="ai-settings__meta">
          Last updated{secret.updatedBy ? ` by ${secret.updatedBy}` : ''}{secret.updatedAt ? ` on ${new Date(secret.updatedAt).toLocaleString('en-IN')}` : ''}
        </p>
      )}
      <form className="ai-settings__row-form" onSubmit={save}>
        <input
          type={secret.name === 'OPENAI_API_KEY' ? 'password' : 'text'}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={secret.name === 'OPENAI_API_KEY' ? 'sk-...' : 'e.g. gpt-5.6'}
          autoComplete="off"
        />
        <button type="submit" className="btn btn--primary btn--sm" disabled={saving}>
          {saving ? 'Saving…' : secret.isSet ? 'Replace' : 'Save'}
        </button>
        {secret.isSet && (
          <button type="button" className="btn btn--ghost btn--sm" disabled={saving} onClick={remove}>Remove</button>
        )}
      </form>
      {error && <p className="field__error">{error}</p>}
    </div>
  )
}

/** Lets the social-media-manager set their own OpenAI key/model, saved encrypted in the database. */
function AiSettings({ status }) {
  const secrets = useApi('/secrets')
  const [open, setOpen] = useState(!status.data?.configured)
  const keys = secrets.data?.filter((s) => s.name in AI_SECRET_LABELS) || []

  function refreshAll() {
    secrets.reload()
    status.reload()
  }

  return (
    <div className="ai-settings">
      <button type="button" className="btn btn--ghost btn--sm" onClick={() => setOpen((v) => !v)}>
        {open ? 'Hide AI settings' : 'AI settings'}
      </button>
      {open && (
        <div className="ai-settings__panel">
          {secrets.loading && !secrets.data && <p className="ai-panel__busy">Loading…</p>}
          {secrets.error && <p className="ai-panel__error">{secrets.error.message}</p>}
          {keys.map((s) => <AiKeyRow key={s.name} secret={s} onChanged={refreshAll} />)}
        </div>
      )}
    </div>
  )
}

function SocialAiStudio() {
  const [tab, setTab] = useState('strategy')
  const status = useApi('/social/ai/status')
  const aiReady = status.data?.configured

  return (
    <div className="social-page__section ai-studio">
      {status.data && !aiReady && (
        <p className="ai-panel__error">The AI assistant is not configured yet. Add your OpenAI API key below to turn it on.</p>
      )}
      <AiSettings status={status} />
      <Tabs tabs={tabs} active={tab} onChange={setTab} />
      {tab === 'strategy' && <StrategyMaker />}
      {tab === 'engagement' && <EngagementCoach />}
      {tab === 'captions' && <CaptionWriter />}
      {tab === 'times' && <BestTimesPanel />}
      {tab === 'formats' && <FormatPerformancePanel />}
    </div>
  )
}

export default SocialAiStudio
