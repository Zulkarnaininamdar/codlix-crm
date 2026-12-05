import { useMemo, useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import Badge from '../../components/common/Badge.jsx'
import KpiCard from '../../components/dashboard/KpiCard.jsx'
import { useApi } from '../../hooks/useApi.js'
import { useLeads } from '../../context/LeadsContext.jsx'
import LogCallModal from './LogCallModal.jsx'
import CallHistoryModal from './CallHistoryModal.jsx'
import { CATEGORY_TONE_BY_OUTCOME, fmtDate, telHref } from './callingHelpers.js'
import {
  LeadsIcon, PhoneIcon, CheckCircleIcon, TrendUpIcon, FollowupsIcon, StarIcon,
} from '../../components/icons/Icons.jsx'
import '../../components/common/PageHeader.css'
import '../../components/common/Button.css'
import '../../components/common/DataTable.css'
import '../../components/common/Form.css'
import '../../components/common/Modal.css'
import '../../components/common/Badge.css'
import './calling.css'

function CallingDashboard() {
  const { leads } = useLeads()
  const { data: stats, error: statsError, loading: statsLoading, reload: reloadStats } = useApi('/calling/dashboard')
  const { data: myCalls, reload: reloadCalls } = useApi('/calling/calls?pageSize=100')
  const [callTarget, setCallTarget] = useState(null)
  const [historyTarget, setHistoryTarget] = useState(null)

  const lastCallByLead = useMemo(() => {
    const map = new Map()
    for (const call of myCalls?.items || []) {
      if (!map.has(call.leadId)) map.set(call.leadId, call)
    }
    return map
  }, [myCalls])

  function handleLogged() {
    reloadStats()
    reloadCalls()
  }

  const kpis = stats ? [
    { label: 'Total Assigned Leads', value: stats.totalAssignedLeads, icon: LeadsIcon, accent: '#6448f4' },
    { label: "Today's Target", value: `${stats.callsAttemptedToday} / ${stats.dailyTarget}`, icon: PhoneIcon, accent: '#9261ee' },
    { label: 'Connected Calls', value: stats.connectedCallsToday, icon: CheckCircleIcon, accent: '#1baf7a' },
    { label: 'Not Answered', value: stats.notAnsweredCallsToday, icon: PhoneIcon, accent: '#eda100' },
    { label: 'Busy', value: stats.busyCallsToday, icon: PhoneIcon, accent: '#eb6834' },
    { label: 'Follow-ups Pending', value: stats.followUpsPending, icon: FollowupsIcon, accent: '#2a78d6' },
    { label: 'Interested Clients', value: stats.interestedClients, icon: StarIcon, accent: '#4d3bc4' },
    { label: 'Daily Performance', value: `${stats.performancePercent}%`, icon: TrendUpIcon, accent: '#1baf7a' },
  ] : []

  return (
    <div className="calling-page">
      <PageHeader title="Calling Dashboard" subtitle="Your assigned leads, today's calling target and performance" />

      {statsError && <p className="calling-note calling-note--error">Could not load your stats. {statsError.message}</p>}

      <div className="calling-kpis">
        {statsLoading && !stats
          ? <p className="calling-note">Loading…</p>
          : kpis.map((k) => <KpiCard key={k.label} {...k} />)}
      </div>

      {stats && (
        <div className="calling-card">
          <div className="calling-progress-head">
            <h3>Today's calling progress</h3>
            <span>{stats.callsAttemptedToday} of {stats.dailyTarget} calls</span>
          </div>
          <div className="calling-progress-bar">
            <div className="calling-progress-bar__fill" style={{ width: `${Math.min(100, stats.performancePercent)}%` }} />
          </div>
        </div>
      )}

      <div className="data-table-wrap">
        <div className="data-table-wrap__toolbar">
          <div className="data-table-wrap__toolbar-title">
            <h3>My Assigned Leads</h3>
            <span>{leads.length} total</span>
          </div>
        </div>
        <div className="data-table-wrap__scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Lead Name</th>
                <th>Company</th>
                <th>Contact Number</th>
                <th>Email</th>
                <th>Status</th>
                <th>Last Call</th>
                <th>Follow-up</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => {
                const lastCall = lastCallByLead.get(lead.id)
                return (
                  <tr key={lead.id}>
                    <td className="data-table__primary">{lead.contactName || '—'}</td>
                    <td className="data-table__secondary">{lead.company}</td>
                    <td className="data-table__secondary">{lead.phone || '—'}</td>
                    <td className="data-table__secondary">{lead.email || '—'}</td>
                    <td><Badge tone={lastCall ? CATEGORY_TONE_BY_OUTCOME[lastCall.outcome] || 'neutral' : 'neutral'}>{lastCall?.outcome || lead.status || 'New'}</Badge></td>
                    <td className="data-table__muted">{lastCall ? fmtDate(lastCall.calledAt) : '—'}</td>
                    <td className="data-table__muted">{lastCall?.followUpDate || '—'}</td>
                    <td>
                      <div className="calling-row-actions">
                        <a
                          href={lead.phone ? telHref(lead.phone) : undefined}
                          className={`btn btn--primary btn--sm${!lead.phone ? ' is-disabled' : ''}`}
                          onClick={() => lead.phone && setCallTarget(lead)}
                          aria-disabled={!lead.phone}
                        >
                          <PhoneIcon /> Call Now
                        </a>
                        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setHistoryTarget(lead)}>
                          Call History
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {leads.length === 0 && <div className="data-table__empty">No leads assigned to you yet.</div>}
        </div>
      </div>

      <LogCallModal open={!!callTarget} onClose={() => setCallTarget(null)} lead={callTarget} onLogged={handleLogged} />
      <CallHistoryModal open={!!historyTarget} onClose={() => setHistoryTarget(null)} lead={historyTarget} />
    </div>
  )
}

export default CallingDashboard
