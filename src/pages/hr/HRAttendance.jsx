import { useMemo, useState } from 'react'
import Badge from '../../components/common/Badge.jsx'
import Drawer from '../../components/common/Drawer.jsx'
import { useCrm } from '../../hooks/useCrm.js'
import { useAuth } from '../../auth/AuthContext.jsx'
import { useConfirm } from '../../components/common/ConfirmProvider.jsx'
import { PlusIcon } from '../../components/icons/Icons.jsx'
import { fmtDate } from '../insights/insightsHelpers.jsx'

const STATUSES = ['Present', 'Absent', 'Half Day', 'On Leave']
const TONE = { Present: 'dark', Absent: 'danger', 'Half Day': 'warning', 'On Leave': 'soft' }

function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

function HRAttendance({ employees, isManager }) {
  const { items, create, remove } = useCrm('attendance')
  const { user } = useAuth()
  const confirm = useConfirm()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ employeeId: user?.employeeId || '', date: todayISO(), status: 'Present', note: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [filterEmployee, setFilterEmployee] = useState('')

  const employeeName = (id) => employees.find((e) => e.id === id)?.name ?? id

  const rows = useMemo(() => {
    const list = filterEmployee ? items.filter((r) => r.employeeId === filterEmployee) : items
    return [...list].sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  }, [items, filterEmployee])

  function openDrawer() {
    setForm({ employeeId: isManager ? '' : user?.employeeId || '', date: todayISO(), status: 'Present', note: '' })
    setError('')
    setOpen(true)
  }

  async function submit(e) {
    e.preventDefault()
    if (!form.employeeId) {
      setError('Select an employee.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await create({ ...form, assignedTo: isManager ? form.employeeId : undefined })
      setOpen(false)
    } catch (err) {
      setError(err.message || 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  async function removeRow(row) {
    if (!(await confirm({ title: 'Delete this record?', message: 'This cannot be undone.', confirmLabel: 'Delete', tone: 'danger' }))) return
    await remove(row.id)
  }

  return (
    <div className="data-table-wrap">
      <div className="data-table-wrap__toolbar">
        <div className="data-table-wrap__toolbar-title">
          <h3>Attendance</h3>
          <span>{rows.length} record{rows.length === 1 ? '' : 's'}</span>
        </div>
        {isManager && (
          <select className="hr-select" value={filterEmployee} onChange={(e) => setFilterEmployee(e.target.value)}>
            <option value="">All employees</option>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        )}
        <button type="button" className="btn btn--primary btn--sm" onClick={openDrawer}>
          <PlusIcon /> Mark Attendance
        </button>
      </div>
      <div className="data-table-wrap__scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Date</th>
              {isManager && <th>Employee</th>}
              <th>Status</th>
              <th>Note</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="data-table__muted">{fmtDate(r.date, { year: 'numeric', month: 'short', day: 'numeric' })}</td>
                {isManager && <td className="data-table__primary">{employeeName(r.employeeId)}</td>}
                <td><Badge tone={TONE[r.status] ?? 'neutral'}>{r.status}</Badge></td>
                <td className="data-table__secondary">{r.note || '—'}</td>
                <td><button type="button" className="data-table__link hr-row-actions__delete" onClick={() => removeRow(r)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <div className="data-table__empty">No attendance records yet.</div>}
      </div>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Mark Attendance"
        footer={
          <>
            <button className="btn btn--ghost btn--block" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" form="attendance-form" className="btn btn--primary btn--block" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          </>
        }
      >
        <form id="attendance-form" onSubmit={submit} noValidate>
          {isManager && (
            <div className="field">
              <label>Employee</label>
              <select value={form.employeeId} onChange={(e) => setForm((p) => ({ ...p, employeeId: e.target.value }))}>
                <option value="">Select employee</option>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
          )}
          <div className="field">
            <label>Date</label>
            <input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} />
          </div>
          <div className="field">
            <label>Status</label>
            <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Note</label>
            <input value={form.note} onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))} />
          </div>
          {error && <p className="field__error">{error}</p>}
        </form>
      </Drawer>
    </div>
  )
}

export default HRAttendance
