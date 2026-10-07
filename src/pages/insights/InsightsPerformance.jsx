import { useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import { useApi } from '../../hooks/useApi.js'
import { api, ApiError } from '../../api/client.js'
import { DataGate, ScoreBadge, Section, StatTile, fmtDateTime, fmtMs, fmtNum } from './insightsHelpers.jsx'
import '../../components/common/PageHeader.css'
import '../../components/common/Button.css'
import '../../components/common/DataTable.css'
import './insights.css'

const TABS = [
  { value: 'page', label: 'Check a Page' },
  { value: 'site', label: 'Site Overview' },
  { value: 'history', label: 'History' },
]

function labelize(key) {
  return key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())
}

function StrategyToggle({ value, onChange }) {
  return (
    <div className="insights-days">
      {['mobile', 'desktop'].map((s) => (
        <button key={s} type="button" className={`insights-days__btn${value === s ? ' is-active' : ''}`} onClick={() => onChange(s)}>
          {labelize(s)}
        </button>
      ))}
    </div>
  )
}

function useManual() {
  const [state, setState] = useState({ loading: false, error: '', data: null })
  async function run(path) {
    setState({ loading: true, error: '', data: null })
    try {
      setState({ loading: false, error: '', data: await api(path) })
    } catch (err) {
      setState({ loading: false, error: err instanceof ApiError ? err.message : 'Something went wrong.', data: null })
    }
  }
  return { ...state, run }
}

function CheckPageTab() {
  const [path, setPath] = useState('/')
  const [strategy, setStrategy] = useState('mobile')
  const [applied, setApplied] = useState({ path: '/', strategy: 'mobile' })
  const { data, error, loading } = useApi(`/pagespeed?path=${encodeURIComponent(applied.path)}&strategy=${applied.strategy}`)

  return (
    <Section title="Check a Page" subtitle="Lighthouse scores, Core Web Vitals and the biggest fixes (cached for an hour)">
      <form
        className="insights-path-row"
        onSubmit={(e) => {
          e.preventDefault()
          setApplied({ path, strategy })
        }}
      >
        <input type="text" value={path} onChange={(e) => setPath(e.target.value)} placeholder="/page-path" />
        <StrategyToggle value={strategy} onChange={setStrategy} />
        <button type="submit" className="btn btn--primary btn--sm">Check Page</button>
      </form>

      <DataGate loading={loading} error={error} data={data}>
        {(d) => (
          <>
            <div className="insights-tiles">
              {Object.entries(d.scores).map(([k, v]) => (
                <StatTile key={k} label={labelize(k)} value={<ScoreBadge score={v} />} />
              ))}
            </div>

            {Object.keys(d.lab).length > 0 && (
              <Section title="Core Web Vitals">
                <div className="insights-tiles">
                  {Object.entries(d.lab).map(([k, v]) => (
                    <StatTile key={k} label={labelize(k)} value={v.display ?? fmtMs(v.value)} />
                  ))}
                </div>
              </Section>
            )}

            {d.opportunities.length > 0 && (
              <Section title="Top Fixes" subtitle="Biggest potential time savings first">
                <ul className="insights-checks">
                  {d.opportunities.map((o) => (
                    <li key={o.id} className="insights-check is-fail">
                      <span className="insights-check__icon">!</span>
                      <span>
                        <span className="insights-check__name">{o.title}</span>
                        <span className="insights-check__detail">Potential savings: {fmtMs(o.savingsMs)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </Section>
            )}
          </>
        )}
      </DataGate>
    </Section>
  )
}

function SiteTab() {
  const [strategy, setStrategy] = useState('mobile')
  const site = useManual()

  return (
    <Section
      title="Site Overview"
      subtitle="Every page in the sitemap, checked in parallel. This can take up to a minute."
      actions={(
        <div className="insights-toolbar" style={{ gap: '0.6rem' }}>
          <StrategyToggle value={strategy} onChange={setStrategy} />
          <button type="button" className="btn btn--secondary btn--sm" disabled={site.loading} onClick={() => site.run(`/pagespeed/site?strategy=${strategy}`)}>
            {site.loading ? 'Checking…' : 'Check Site'}
          </button>
        </div>
      )}
    >
      {site.error && <p className="insights-note">{site.error}</p>}
      {site.data && (
        <>
          <div className="insights-tiles">
            {Object.entries(site.data.averages).map(([k, v]) => (
              <StatTile key={k} label={labelize(k)} value={<ScoreBadge score={v} />} />
            ))}
            <StatTile label="Pages Checked" value={fmtNum(site.data.pagesChecked)} />
          </div>
          <div className="data-table-wrap__scroll">
            <table className="data-table">
              <thead><tr><th>Page</th><th>Performance</th><th>LCP</th><th>CLS</th></tr></thead>
              <tbody>
                {site.data.pages.map((p) => (
                  <tr key={p.path}>
                    <td className="data-table__secondary">{p.path}</td>
                    <td>{p.error ? <span className="data-table__muted">Error</span> : <ScoreBadge score={p.scores.performance} />}</td>
                    <td className="data-table__muted">{p.lcp || '—'}</td>
                    <td className="data-table__muted">{p.cls || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Section>
  )
}

function HistoryTab() {
  const [path, setPath] = useState('/')
  const [strategy, setStrategy] = useState('mobile')
  const [applied, setApplied] = useState({ path: '/', strategy: 'mobile' })
  const { data, error, loading } = useApi(`/pagespeed/history?path=${encodeURIComponent(applied.path)}&strategy=${applied.strategy}&limit=30`)

  return (
    <Section title="History" subtitle="Past checks of a page, newest first">
      <form
        className="insights-path-row"
        onSubmit={(e) => {
          e.preventDefault()
          setApplied({ path, strategy })
        }}
      >
        <input type="text" value={path} onChange={(e) => setPath(e.target.value)} placeholder="/page-path" />
        <StrategyToggle value={strategy} onChange={setStrategy} />
        <button type="submit" className="btn btn--primary btn--sm">Show History</button>
      </form>

      <DataGate loading={loading} error={error} data={data} hideSetupLink empty="No checks recorded for this page yet. Use Check a Page first.">
        {(rows) => (
          <div className="data-table-wrap__scroll">
            <table className="data-table">
              <thead><tr><th>Checked</th><th>Performance</th><th>Accessibility</th><th>Best Practices</th><th>SEO</th><th>LCP</th><th>CLS</th></tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td className="data-table__muted">{fmtDateTime(r.checkedAt)}</td>
                    <td><ScoreBadge score={r.performance} /></td>
                    <td><ScoreBadge score={r.accessibility} /></td>
                    <td><ScoreBadge score={r.bestPractices} /></td>
                    <td><ScoreBadge score={r.seo} /></td>
                    <td className="data-table__muted">{fmtMs(r.lcpMs)}</td>
                    <td className="data-table__muted">{r.cls ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DataGate>
    </Section>
  )
}

function InsightsPerformance() {
  const [tab, setTab] = useState('page')

  return (
    <div className="insights-page">
      <PageHeader title="Site Performance" subtitle="PageSpeed Insights (Lighthouse) for codlixtech.in" />
      <Tabs tabs={TABS} active={tab} onChange={setTab} />
      {tab === 'page' && <CheckPageTab />}
      {tab === 'site' && <SiteTab />}
      {tab === 'history' && <HistoryTab />}
    </div>
  )
}

export default InsightsPerformance
