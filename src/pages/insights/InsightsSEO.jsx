import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import { useApi } from '../../hooks/useApi.js'
import { api, ApiError } from '../../api/client.js'
import { DataGate, DaysTabs, ScoreBadge, Section, StatTile, fmtMs, fmtNum, fmtPercent } from './insightsHelpers.jsx'
import '../../components/common/PageHeader.css'
import '../../components/common/Button.css'
import '../../components/common/DataTable.css'
import '../../components/common/Form.css'
import './insights.css'

const TABS = [
  { value: 'audit', label: 'Site Audit' },
  { value: 'search', label: 'Search Performance' },
]

/** Runs a GET on demand (e.g. a slow crawl or an inspection call) instead of fetching automatically. */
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

function AuditResult({ d }) {
  return (
    <>
      <div className="insights-tiles">
        <StatTile label="Score" value={<ScoreBadge score={d.score} />} />
        <StatTile label="Checks Passed" value={`${d.passed} / ${d.checks.length}`} />
        <StatTile label="Word Count" value={fmtNum(d.page.wordCount)} />
        <StatTile label="Response Time" value={fmtMs(d.page.responseMs)} />
      </div>
      <ul className="insights-checks">
        {d.checks.map((c) => (
          <li key={c.check} className={`insights-check ${c.passed ? 'is-pass' : 'is-fail'}`}>
            <span className="insights-check__icon">{c.passed ? '✓' : '✕'}</span>
            <span>
              <span className="insights-check__name">{c.check}</span>
              <span className="insights-check__detail">{c.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}

function SiteAuditTab() {
  const [path, setPath] = useState('/')
  const [appliedPath, setAppliedPath] = useState('/')
  const { data, error, loading } = useApi(`/seo/audit?path=${encodeURIComponent(appliedPath)}`)
  const site = useManual()

  return (
    <>
      <Section title="Audit a Page" subtitle="On-page SEO check of one live page, with a 0-100 score">
        <form
          className="insights-path-row"
          onSubmit={(e) => {
            e.preventDefault()
            setAppliedPath(path)
          }}
        >
          <input type="text" value={path} onChange={(e) => setPath(e.target.value)} placeholder="/page-path" />
          <button type="submit" className="btn btn--primary btn--sm">Check Page</button>
        </form>
        <DataGate loading={loading} error={error} data={data} hideSetupLink>
          {(d) => <AuditResult d={d} />}
        </DataGate>
      </Section>

      <Section
        title="Whole Site Audit"
        subtitle="Checks every page in the sitemap, plus robots.txt and sitemap health. This can take a minute."
        actions={
          <button type="button" className="btn btn--secondary btn--sm" disabled={site.loading} onClick={() => site.run('/seo/site-audit')}>
            {site.loading ? 'Checking…' : 'Audit Whole Site'}
          </button>
        }
      >
        {site.error && <p className="insights-note">{site.error}</p>}
        {site.data && (
          <>
            <div className="insights-tiles">
              <StatTile label="Average Score" value={<ScoreBadge score={site.data.averageScore} />} />
              <StatTile label="Pages Checked" value={fmtNum(site.data.pagesChecked)} />
              <StatTile label="robots.txt" value={site.data.robotsTxt.found ? 'Found' : 'Missing'} />
              <StatTile label="Sitemap URLs" value={fmtNum(site.data.sitemapUrls)} />
            </div>
            {site.data.commonIssues.length > 0 && (
              <div>
                <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.82rem', color: '#a3a3ab', textTransform: 'uppercase' }}>Most Common Issues</h4>
                <ul className="insights-checks">
                  {site.data.commonIssues.map((c) => (
                    <li key={c.check} className="insights-check is-fail">
                      <span className="insights-check__icon">!</span>
                      <span className="insights-check__name">{c.check} — {c.pages} page(s)</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="data-table-wrap__scroll">
              <table className="data-table">
                <thead><tr><th>Page</th><th>Score</th><th>Issues</th></tr></thead>
                <tbody>
                  {site.data.pages.map((p) => (
                    <tr key={p.path}>
                      <td>
                        <p className="data-table__primary">{p.title || p.path}</p>
                        <p className="data-table__secondary">{p.path}</p>
                      </td>
                      <td>{p.error ? <span className="data-table__muted">Error</span> : <ScoreBadge score={p.score} />}</td>
                      <td className="data-table__muted">{p.error || (p.failed.length ? p.failed.join(', ') : 'None')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Section>
    </>
  )
}

function KeywordsSection({ days }) {
  const { data, error, loading } = useApi(`/seo/keywords?days=${days}&limit=25`)
  return (
    <Section title="Top Keywords" subtitle="Search terms people used to find the site">
      <DataGate loading={loading} error={error} data={data} hideSetupLink empty="No search queries in this period.">
        {(rows) => (
          <div className="data-table-wrap__scroll">
            <table className="data-table">
              <thead><tr><th>Query</th><th>Clicks</th><th>Impressions</th><th>CTR</th><th>Position</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.query}>
                    <td className="data-table__primary">{r.query}</td>
                    <td className="data-table__muted">{fmtNum(r.clicks)}</td>
                    <td className="data-table__muted">{fmtNum(r.impressions)}</td>
                    <td className="data-table__muted">{fmtPercent(r.ctr)}</td>
                    <td className="data-table__muted">{r.position}</td>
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

function PagesSection({ days }) {
  const { data, error, loading } = useApi(`/seo/pages?days=${days}&limit=25`)
  return (
    <Section title="Pages in Search" subtitle="How each page performs in Google search">
      <DataGate loading={loading} error={error} data={data} hideSetupLink empty="No page data in this period.">
        {(rows) => (
          <div className="data-table-wrap__scroll">
            <table className="data-table">
              <thead><tr><th>Page</th><th>Clicks</th><th>Impressions</th><th>CTR</th><th>Position</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.page}>
                    <td className="data-table__secondary">{r.page}</td>
                    <td className="data-table__muted">{fmtNum(r.clicks)}</td>
                    <td className="data-table__muted">{fmtNum(r.impressions)}</td>
                    <td className="data-table__muted">{fmtPercent(r.ctr)}</td>
                    <td className="data-table__muted">{r.position}</td>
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

function OpportunitiesSection({ days }) {
  const { data, error, loading } = useApi(`/seo/opportunities?days=${days}`)
  return (
    <DataGate loading={loading} error={error} data={data} hideSetupLink>
      {(d) => (
        <>
          <Section title="Striking Distance Keywords" subtitle={d.tips.strikingDistance}>
            {d.strikingDistance.length === 0 ? <p className="insights-note">None found for this period.</p> : (
              <div className="data-table-wrap__scroll">
                <table className="data-table">
                  <thead><tr><th>Query</th><th>Position</th><th>Impressions</th><th>Clicks</th></tr></thead>
                  <tbody>
                    {d.strikingDistance.map((r) => (
                      <tr key={r.query}>
                        <td className="data-table__primary">{r.query}</td>
                        <td className="data-table__muted">{r.position}</td>
                        <td className="data-table__muted">{fmtNum(r.impressions)}</td>
                        <td className="data-table__muted">{fmtNum(r.clicks)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
          <Section title="Low Click-Through Pages" subtitle={d.tips.lowCtrPages}>
            {d.lowCtrPages.length === 0 ? <p className="insights-note">None found for this period.</p> : (
              <div className="data-table-wrap__scroll">
                <table className="data-table">
                  <thead><tr><th>Page</th><th>Impressions</th><th>CTR</th></tr></thead>
                  <tbody>
                    {d.lowCtrPages.map((r) => (
                      <tr key={r.page}>
                        <td className="data-table__secondary">{r.page}</td>
                        <td className="data-table__muted">{fmtNum(r.impressions)}</td>
                        <td className="data-table__muted">{fmtPercent(r.ctr)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </>
      )}
    </DataGate>
  )
}

function IndexingSection() {
  const [path, setPath] = useState('/')
  const indexing = useManual()
  return (
    <Section title="Indexing Check" subtitle="Whether Google has indexed a page, and when it last crawled it">
      <form
        className="insights-path-row"
        onSubmit={(e) => {
          e.preventDefault()
          indexing.run(`/seo/indexing?path=${encodeURIComponent(path)}`)
        }}
      >
        <input type="text" value={path} onChange={(e) => setPath(e.target.value)} placeholder="/page-path" />
        <button type="submit" className="btn btn--primary btn--sm" disabled={indexing.loading}>
          {indexing.loading ? 'Checking…' : 'Check Page'}
        </button>
      </form>
      {indexing.error && <p className="insights-note">{indexing.error}</p>}
      {indexing.data && (
        <ul className="kv-list">
          <li><span className="kv-label">Verdict</span><p>{indexing.data.verdict || '—'}</p></li>
          <li><span className="kv-label">Coverage</span><p>{indexing.data.coverageState || '—'}</p></li>
          <li><span className="kv-label">Last Crawled</span><p>{indexing.data.lastCrawlTime ? new Date(indexing.data.lastCrawlTime).toLocaleString('en-IN') : '—'}</p></li>
          <li><span className="kv-label">Mobile Usability</span><p>{indexing.data.mobileUsability || '—'}</p></li>
          {indexing.data.inspectionLink && (
            <li>
              <a href={indexing.data.inspectionLink} target="_blank" rel="noreferrer" className="data-table__link">
                Open in Search Console
              </a>
            </li>
          )}
        </ul>
      )}
    </Section>
  )
}

function SearchPerformanceTab({ days }) {
  const overview = useApi(`/seo/overview?days=${days}`)

  if (overview.loading && !overview.data) return <p className="insights-note">Loading…</p>
  if (overview.error) {
    return (
      <div className="insights-setup">
        <p>{overview.error.message}</p>
        <Link to="/insights/integrations" className="btn btn--secondary btn--sm">Set up in Integrations</Link>
      </div>
    )
  }

  const c = overview.data.current
  const chg = overview.data.changePercent
  return (
    <>
      <div className="insights-tiles">
        <StatTile label="Clicks" value={fmtNum(c.clicks)} change={chg.clicks} />
        <StatTile label="Impressions" value={fmtNum(c.impressions)} change={chg.impressions} />
        <StatTile label="CTR" value={fmtPercent(c.ctr)} change={chg.ctr} />
        <StatTile label="Avg. Position" value={fmtNum(c.position)} change={chg.position} />
      </div>
      <KeywordsSection days={days} />
      <PagesSection days={days} />
      <OpportunitiesSection days={days} />
      <IndexingSection />
    </>
  )
}

function InsightsSEO() {
  const [tab, setTab] = useState('audit')
  const [days, setDays] = useState(28)

  return (
    <div className="insights-page">
      <PageHeader title="SEO" subtitle="On-page checks and Google Search performance for codlixtech.in" />

      <div className="insights-toolbar">
        <Tabs tabs={TABS} active={tab} onChange={setTab} />
        {tab === 'search' && <DaysTabs value={days} onChange={setDays} />}
      </div>

      {tab === 'audit' && <SiteAuditTab />}
      {tab === 'search' && <SearchPerformanceTab days={days} />}
    </div>
  )
}

export default InsightsSEO
