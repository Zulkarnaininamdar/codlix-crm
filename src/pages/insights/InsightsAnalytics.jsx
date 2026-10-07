import { useState } from 'react'
import Badge from '../../components/common/Badge.jsx'
import PageHeader from '../../components/common/PageHeader.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import { useApi } from '../../hooks/useApi.js'
import { RefreshIcon } from '../../components/icons/Icons.jsx'
import { DataGate, DaysTabs, Section, StatTile, fmtDate, fmtNum, fmtPercent, fmtSeconds } from './insightsHelpers.jsx'
import '../../components/common/PageHeader.css'
import '../../components/common/Button.css'
import '../../components/common/DataTable.css'
import './insights.css'

const TABS = [
  { value: 'overview', label: 'Overview' },
  { value: 'audience', label: 'Audience' },
  { value: 'realtime', label: 'Realtime' },
  { value: 'leads', label: 'Leads' },
]

function OverviewTab({ days }) {
  const { data, error, loading } = useApi(`/analytics/dashboard?days=${days}`)
  return (
    <DataGate loading={loading} error={error} data={data} empty="No analytics data for this period yet.">
      {(d) => {
        const c = d.overview.current
        const chg = d.overview.changePercent
        return (
          <>
            <div className="insights-tiles">
              <StatTile label="Visitors" value={fmtNum(c.activeUsers)} change={chg.activeUsers} />
              <StatTile label="New Visitors" value={fmtNum(c.newUsers)} change={chg.newUsers} />
              <StatTile label="Sessions" value={fmtNum(c.sessions)} change={chg.sessions} />
              <StatTile label="Page Views" value={fmtNum(c.screenPageViews)} change={chg.screenPageViews} />
              <StatTile label="Engagement Rate" value={fmtPercent(c.engagementRate, false)} change={chg.engagementRate} />
              <StatTile label="Bounce Rate" value={fmtPercent(c.bounceRate, false)} change={chg.bounceRate} />
              <StatTile label="Avg. Session" value={fmtSeconds(c.averageSessionDuration)} change={chg.averageSessionDuration} />
            </div>

            <Section title="Daily Traffic" subtitle="Visitors, sessions and page views per day">
              {d.traffic.length === 0 ? (
                <p className="insights-note">No traffic recorded yet.</p>
              ) : (
                <div className="data-table-wrap__scroll">
                  <table className="data-table">
                    <thead><tr><th>Date</th><th>Visitors</th><th>New Visitors</th><th>Sessions</th><th>Page Views</th></tr></thead>
                    <tbody>
                      {[...d.traffic].reverse().map((r) => (
                        <tr key={r.date}>
                          <td className="data-table__muted">{fmtDate(r.date)}</td>
                          <td className="data-table__primary">{fmtNum(r.activeUsers)}</td>
                          <td className="data-table__muted">{fmtNum(r.newUsers)}</td>
                          <td className="data-table__muted">{fmtNum(r.sessions)}</td>
                          <td className="data-table__muted">{fmtNum(r.screenPageViews)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Section>

            <Section title="Top Pages">
              {d.topPages.length === 0 ? (
                <p className="insights-note">No page views recorded yet.</p>
              ) : (
                <div className="data-table-wrap__scroll">
                  <table className="data-table">
                    <thead><tr><th>Page</th><th>Views</th><th>Visitors</th><th>Avg. Engagement</th><th>Bounce Rate</th></tr></thead>
                    <tbody>
                      {d.topPages.map((p) => (
                        <tr key={p.pagePath}>
                          <td>
                            <p className="data-table__primary">{p.pageTitle || p.pagePath}</p>
                            <p className="data-table__secondary">{p.pagePath}</p>
                          </td>
                          <td className="data-table__muted">{fmtNum(p.screenPageViews)}</td>
                          <td className="data-table__muted">{fmtNum(p.activeUsers)}</td>
                          <td className="data-table__muted">{fmtSeconds(p.avgEngagementSeconds)}</td>
                          <td className="data-table__muted">{fmtPercent(p.bounceRate, false)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Section>

            <Section title="Channels" subtitle="Where sessions come from">
              {d.channels.length === 0 ? (
                <p className="insights-note">No channel data yet.</p>
              ) : (
                <div className="data-table-wrap__scroll">
                  <table className="data-table">
                    <thead><tr><th>Channel</th><th>Sessions</th><th>Visitors</th><th>Engagement Rate</th></tr></thead>
                    <tbody>
                      {d.channels.map((ch) => (
                        <tr key={ch.sessionDefaultChannelGroup}>
                          <td className="data-table__primary">{ch.sessionDefaultChannelGroup}</td>
                          <td className="data-table__muted">{fmtNum(ch.sessions)}</td>
                          <td className="data-table__muted">{fmtNum(ch.activeUsers)}</td>
                          <td className="data-table__muted">{fmtPercent(ch.engagementRate, false)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Section>
          </>
        )
      }}
    </DataGate>
  )
}

function SimpleStatTable({ title, rows, dimensionKey, dimensionLabel }) {
  return (
    <Section title={title}>
      {!rows || rows.length === 0 ? (
        <p className="insights-note">No data yet.</p>
      ) : (
        <div className="data-table-wrap__scroll">
          <table className="data-table">
            <thead><tr><th>{dimensionLabel}</th><th>Visitors</th><th>Sessions</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td className="data-table__primary">{r[dimensionKey] || '(not set)'}</td>
                  <td className="data-table__muted">{fmtNum(r.activeUsers)}</td>
                  <td className="data-table__muted">{fmtNum(r.sessions)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  )
}

function AudienceTab({ days }) {
  const { data, error, loading } = useApi(`/analytics/audience?days=${days}`)
  return (
    <DataGate loading={loading} error={error} data={data} empty="No audience data for this period yet.">
      {(d) => (
        <>
          <SimpleStatTable title="Countries" rows={d.countries} dimensionKey="country" dimensionLabel="Country" />
          <SimpleStatTable title="Cities" rows={d.cities} dimensionKey="city" dimensionLabel="City" />
          <SimpleStatTable title="Devices" rows={d.devices} dimensionKey="deviceCategory" dimensionLabel="Device" />
          <SimpleStatTable title="New vs Returning" rows={d.newVsReturning} dimensionKey="newVsReturning" dimensionLabel="Visitor" />
          <SimpleStatTable title="Browsers" rows={d.browsers} dimensionKey="browser" dimensionLabel="Browser" />
        </>
      )}
    </DataGate>
  )
}

function RealtimeTab() {
  const { data, error, loading, reload } = useApi('/analytics/realtime')
  return (
    <>
      <div className="insights-toolbar">
        <p className="insights-note" style={{ padding: 0 }}>Visitors active in the last 30 minutes.</p>
        <button type="button" className="btn btn--ghost btn--sm" onClick={reload}>
          <RefreshIcon /> Refresh
        </button>
      </div>
      <DataGate loading={loading} error={error} data={data} empty="No active visitors right now.">
        {(d) => (
          <>
            <div className="insights-tiles">
              <StatTile label="Active Right Now" value={fmtNum(d.activeUsers)} />
            </div>
            <Section title="Active Pages">
              {d.pages.length === 0 ? <p className="insights-note">No active pages.</p> : (
                <ul className="insights-checks">
                  {d.pages.map((p) => (
                    <li className="insights-check" key={p.unifiedScreenName}>
                      <span className="data-table__primary">{p.unifiedScreenName}</span>
                      <span className="insights-check__detail" style={{ marginLeft: 'auto' }}>{fmtNum(p.activeUsers)} active</span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
            <div className="insights-tiles">
              <SimpleStatTable title="By Country" rows={d.countries} dimensionKey="country" dimensionLabel="Country" />
              <SimpleStatTable title="By Device" rows={d.devices} dimensionKey="deviceCategory" dimensionLabel="Device" />
            </div>
          </>
        )}
      </DataGate>
    </>
  )
}

function LeadsTab({ days }) {
  const { data, error, loading } = useApi(`/analytics/leads?days=${days}`)
  return (
    <DataGate loading={loading} error={error} data={data} empty="No website leads in this period.">
      {(d) => (
        <>
          <div className="insights-tiles">
            <StatTile label="Website Leads" value={fmtNum(d.saved.total)} />
            <StatTile label="Conversion Rate" value={d.conversionRate !== null ? `${d.conversionRate}%` : '—'} />
            {d.ga && <StatTile label="Visitors (GA)" value={fmtNum(d.ga.visitors)} />}
          </div>
          {d.gaError && (
            <p className="insights-note">Google Analytics source breakdown is unavailable: {d.gaError}</p>
          )}
          <Section title="By Form Type">
            {d.saved.byType.length === 0 ? <p className="insights-note">No submissions yet.</p> : (
              <div className="data-table-wrap__scroll">
                <table className="data-table">
                  <thead><tr><th>Form</th><th>Submissions</th></tr></thead>
                  <tbody>
                    {d.saved.byType.map((t) => (
                      <tr key={t.type}>
                        <td><Badge tone="medium">{t.type}</Badge></td>
                        <td className="data-table__primary">{fmtNum(t.count)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
          <Section title="By Source" subtitle="Where the lead's visit was attributed to">
            {d.saved.bySource.length === 0 ? <p className="insights-note">No attribution recorded yet.</p> : (
              <div className="data-table-wrap__scroll">
                <table className="data-table">
                  <thead><tr><th>Source</th><th>Submissions</th></tr></thead>
                  <tbody>
                    {d.saved.bySource.map((s) => (
                      <tr key={s.source}>
                        <td className="data-table__primary">{s.source}</td>
                        <td className="data-table__muted">{fmtNum(s.count)}</td>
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

function InsightsAnalytics() {
  const [tab, setTab] = useState('overview')
  const [days, setDays] = useState(28)

  return (
    <div className="insights-page">
      <PageHeader title="Website Analytics" subtitle="Traffic, audience and leads for codlixtech.in (Google Analytics 4)" />

      <div className="insights-toolbar">
        <Tabs tabs={TABS} active={tab} onChange={setTab} />
        {tab !== 'realtime' && <DaysTabs value={days} onChange={setDays} />}
      </div>

      {tab === 'overview' && <OverviewTab days={days} />}
      {tab === 'audience' && <AudienceTab days={days} />}
      {tab === 'realtime' && <RealtimeTab />}
      {tab === 'leads' && <LeadsTab days={days} />}
    </div>
  )
}

export default InsightsAnalytics
