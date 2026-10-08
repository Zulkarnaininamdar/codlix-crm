import { useMemo, useState } from 'react'
import Badge from '../../components/common/Badge.jsx'
import Drawer from '../../components/common/Drawer.jsx'
import { useCrm } from '../../hooks/useCrm.js'
import { useAuth } from '../../auth/AuthContext.jsx'
import { useConfirm } from '../../components/common/ConfirmProvider.jsx'
import { PlusIcon } from '../../components/icons/Icons.jsx'
import { fmtDate } from '../insights/insightsHelpers.jsx'

const LEAVE_TYPES = ['Casual', 'Sick', 'Earned', 'Unpaid']
const TONE = { Pending: 'warning', Approved: 'dark', Rejected: 'danger' }

function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

function dayCount(start, end) {
  if (!start || !end) return null
  const days = Math.round((new Date(end) - new Date(start)) / 86400000) + 1
  return days > 0 ? days : null
}

function HRLeave({ employees, isManager }) {
  const { items, create, update, remove } = useCrm('leave-requests')
  const { user } = useAuth()
  const confirm = useConfirm()
  const [open, setOpen] = useState(false)
  const emptyForm = { leaveType: 'Casual', startDate: todayISO(), endDate: todayISO(), reason: '' }
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState('')

  const employeeName = (id) => employees.find((e) => e.id === id)?.name ?? id
  const rows = useMemo(() => [...items].sort((a, b) => (b.startDate || '').localeCompare(a.startDate || '')), [items])

  async function submit(e) {
    e.preventDefault()
    if (!form.startDate || !form.endDate) {
      setError('Start and end date are required.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await create({ ...form, employeeId: user.employeeId, status: 'Pending' })
      setOpen(false)
      setForm(emptyForm)
    } catch (err) {
      setError(err.message || 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  async function setStatus(row, status) {
    setActionError('')
    try {
      await update(row.id, { status })
    } catch (err) {
      setActionError(err.message || 'Could not update.')
    }
  }

  async function removeRow(row) {
    if (!(await confirm({ title: 'Delete this leave request?', message: 'This cannot be undone.', confirmLabel: 'Delete', tone: 'danger' }))) return
    await remove(row.id)
  }

  return (
    <div className="data-table-wrap">
      <div className="data-table-wrap__toolbar">
        <div className="data-table-wrap__toolbar-title">
          <h3>Leave Requests</h3>
          <span>{rows.length} request{rows.length === 1 ? '' : 's'}</span>
        </div>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => setOpen(true)}>
          <PlusIcon /> Request Leave
        </button>
      </div>
      {actionError && <p className="field__error" style={{ margin: '0 1.25rem 0.9rem' }}>{actionError}</p>}
      <div className="data-table-wrap__scroll">
        <table className="data-table">
          <thead>
            <tr>
              {isManager && <th>Employee</th>}
              <th>Type</th>
              <th>Dates</th>
              <th>Days</th>
              <th>Reason</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                {isManager && <td className="data-table__primary">{employeeName(r.employeeId)}</td>}
                <td className="data-table__muted">{r.leaveType}</td>
                <td className="data-table__muted">{fmtDate(r.startDate)} – {fmtDate(r.endDate)}</td>
                <td className="data-table__muted">{dayCount(r.startDate, r.endDate) ?? '—'}</td>
                <td className="data-table__secondary">{r.reason || '—'}</td>
                <td><Badge tone={TONE[r.status] ?? 'neutral'}>{r.status}</Badge></td>
                <td>
                  <div className="hr-row-actions">
                    {isManager && r.status === 'Pending' && (
                      <>
                        <button type="button" className="data-table__link" onClick={() => setStatus(r, 'Approved')}>Approve</button>
                        <button type="button" className="data-table__link hr-row-actions__delete" onClick={() => setStatus(r, 'Rejected')}>Reject</button>
                      </>
                    )}
                    <button type="button" className="data-table__link hr-row-actions__delete" onClick={() => removeRow(r)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <div className="data-table__empty">No leave requests yet.</div>}
      </div>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Request Leave"
        footer={
          <>
            <button className="btn btn--ghost btn--block" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" form="leave-form" className="btn btn--primary btn--block" disabled={saving}>{saving ? 'Saving…' : 'Submit Request'}</button>
          </>
        }
      >
        <form id="leave-form" onSubmit={submit} noValidate>
          <div className="field">
            <label>Leave Type</label>
            <select value={form.leaveType} onChange={(e) => setForm((p) => ({ ...p, leaveType: e.target.value }))}>
              {LEAVE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Start Date</label>
            <input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} />
          </div>
          <div className="field">
            <label>End Date</label>
            <input type="date" value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} />
          </div>
          <div className="field">
            <label>Reason</label>
            <textarea value={form.reason} onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))} placeholder="Optional" />
          </div>
          {error && <p className="field__error">{error}</p>}
        </form>
      </Drawer>
    </div>
  )
}

export default HRLeave
