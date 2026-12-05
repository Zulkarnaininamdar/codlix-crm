import { useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import Badge from '../../components/common/Badge.jsx'
import TableFooter from '../../components/common/TableFooter.jsx'
import { useApi } from '../../hooks/useApi.js'
import { CATEGORY_TONE_BY_OUTCOME, fmtDate } from './callingHelpers.js'
import '../../components/common/PageHeader.css'
import '../../components/common/DataTable.css'
import '../../components/common/Badge.css'
import './calling.css'

const PAGE_SIZE = 20

function fmtTime(value) {
  return value ? new Date(value).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : '—'
}

function CallingHistory() {
  const [page, setPage] = useState(1)
  const { data, error, loading } = useApi(`/calling/calls?page=${page}&pageSize=${PAGE_SIZE}`)
  const calls = data?.items || []
  const total = data?.total || 0

  return (
    <div className="calling-page">
      <PageHeader title="My Calling History" subtitle="Every call you've logged, newest first" />

      <div className="data-table-wrap">
        <div className="data-table-wrap__toolbar">
          <div className="data-table-wrap__toolbar-title">
            <h3>Calls</h3>
            <span>{total} total</span>
          </div>
        </div>
        <div className="data-table-wrap__scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Lead Name</th>
                <th>Phone Number</th>
                <th>Call Date</th>
                <th>Call Time</th>
                <th>Duration</th>
                <th>Outcome</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {calls.map((call) => (
                <tr key={call.id}>
                  <td className="data-table__primary">{call.leadName}</td>
                  <td className="data-table__secondary">{call.phone || '—'}</td>
                  <td className="data-table__muted">{fmtDate(call.calledAt)}</td>
                  <td className="data-table__muted">{fmtTime(call.calledAt)}</td>
                  <td className="data-table__muted">{call.durationSeconds != null ? `${Math.round(call.durationSeconds / 60)} min` : '—'}</td>
                  <td><Badge tone={CATEGORY_TONE_BY_OUTCOME[call.outcome] || 'neutral'}>{call.outcome}</Badge></td>
                  <td className="data-table__secondary">{call.notes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && calls.length === 0 && (
            <div className="data-table__empty">{error ? `Could not load your calls. ${error.message}` : 'No calls logged yet.'}</div>
          )}
        </div>
        {total > 0 && <TableFooter page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />}
      </div>
    </div>
  )
}

export default CallingHistory
