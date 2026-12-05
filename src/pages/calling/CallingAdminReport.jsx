import PageHeader from '../../components/common/PageHeader.jsx'
import KpiCard from '../../components/dashboard/KpiCard.jsx'
import { useApi } from '../../hooks/useApi.js'
import { apiDownload } from '../../api/client.js'
import { fmtDateTime } from './callingHelpers.js'
import { PhoneIcon, CheckCircleIcon, TrendUpIcon, DownloadIcon } from '../../components/icons/Icons.jsx'
import '../../components/common/PageHeader.css'
import '../../components/common/Button.css'
import '../../components/common/DataTable.css'
import './calling.css'

async function downloadReport() {
  const blob = await apiDownload('/calling/admin/report/export')
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'calling-report.csv'
  a.click()
  URL.revokeObjectURL(url)
}

function CallingAdminReport() {
  const { data, error, loading } = useApi('/calling/admin/report')
  const employees = data?.employees || []
  const totals = data?.totals

  return (
    <div className="calling-page">
      <PageHeader title="Calling Reports" subtitle="Employee-wise calling performance across the sales team">
        <button type="button" className="btn btn--secondary" onClick={downloadReport}>
          <DownloadIcon /> Export CSV
        </button>
      </PageHeader>

      {error && <p className="calling-note calling-note--error">Could not load the report. {error.message}</p>}

      {totals && (
        <div className="calling-kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <KpiCard label="Calls Today (all reps)" value={totals.totalCallsToday} icon={PhoneIcon} accent="#6448f4" />
          <KpiCard label="Connected Today" value={totals.totalConnectedToday} icon={CheckCircleIcon} accent="#1baf7a" />
          <KpiCard label="Total Calls (all time)" value={totals.totalCallsAllTime} icon={TrendUpIcon} accent="#9261ee" />
        </div>
      )}

      <div className="data-table-wrap">
        <div className="data-table-wrap__toolbar">
          <div className="data-table-wrap__toolbar-title">
            <h3>Employee-wise Performance</h3>
            <span>{employees.length} employees</span>
          </div>
        </div>
        <div className="data-table-wrap__scroll calling-admin-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Assigned Leads</th>
                <th>Calls Today</th>
                <th>Target</th>
                <th>Connected</th>
                <th>Not Answered</th>
                <th>Busy</th>
                <th>Follow-ups Pending</th>
                <th>Interested</th>
                <th>Performance</th>
                <th>Total Calls</th>
                <th>Last Call</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((e) => (
                <tr key={e.employeeId}>
                  <td className="data-table__primary">{e.name}</td>
                  <td className="data-table__secondary">{e.totalAssignedLeads}</td>
                  <td className="data-table__secondary">{e.callsAttemptedToday}</td>
                  <td className="data-table__muted">{e.dailyTarget}</td>
                  <td className="data-table__secondary">{e.connectedCallsToday}</td>
                  <td className="data-table__secondary">{e.notAnsweredCallsToday}</td>
                  <td className="data-table__secondary">{e.busyCallsToday}</td>
                  <td className="data-table__secondary">{e.followUpsPending}</td>
                  <td className="data-table__secondary">{e.interestedClients}</td>
                  <td className="data-table__secondary">{e.performancePercent}%</td>
                  <td className="data-table__muted">{e.totalCallsAllTime}</td>
                  <td className="data-table__muted">{fmtDateTime(e.lastCallAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && employees.length === 0 && (
            <div className="data-table__empty">No calling activity recorded yet.</div>
          )}
        </div>
      </div>
    </div>
  )
}

export default CallingAdminReport
