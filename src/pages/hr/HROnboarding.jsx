import { useMemo, useState } from 'react'
import Badge from '../../components/common/Badge.jsx'
import Drawer from '../../components/common/Drawer.jsx'
import { useCrm } from '../../hooks/useCrm.js'
import { useAuth } from '../../auth/AuthContext.jsx'
import { useConfirm } from '../../components/common/ConfirmProvider.jsx'
import { PlusIcon } from '../../components/icons/Icons.jsx'
import { fmtDate } from '../insights/insightsHelpers.jsx'

const TYPES = ['Onboarding', 'Offboarding']

function HROnboarding({ employees, isManager }) {
  const { items, create, update, remove } = useCrm('onboarding-tasks')
  const { user } = useAuth()
  const confirm = useConfirm()
  const [open, setOpen] = useState(false)
  const emptyForm = { employeeId: '', title: '', type: 'Onboarding', dueDate: '' }
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [filterEmployee, setFilterEmployee] = useState('')

  const employeeName = (id) => employees.find((e) => e.id === id)?.name ?? id
  const rows = useMemo(() => {
    const list = filterEmployee ? items.filter((r) => r.employeeId === filterEmployee) : items
    return [...list].sort((a, b) => Number(!!a.done) - Number(!!b.done) || (a.dueDate || '').localeCompare(b.dueDate || ''))
  }, [items, filterEmployee])

  function openDrawer() {
    setForm({ ...emptyForm, employeeId: isManager ? '' : user?.employeeId || '' })
    setError('')
    setOpen(true)
  }

  async function submit(e) {
    e.preventDefault()
    if (!form.employeeId || !form.title.trim()) {
      setError('Employee and task title are required.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await create({ ...form, title: form.title.trim(), done: false, assignedTo: isManager ? form.employeeId : undefined })
      setOpen(false)
    } catch (err) {
      setError(err.message || 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  async function toggle(row) {
    await update(row.id, { done: !row.done })
  }

  async function removeRow(row) {
    if (!(await confirm({ title: `Delete "${row.title}"?`, message: 'This cannot be undone.', confirmLabel: 'Delete', tone: 'danger' }))) return
    await remove(row.id)
  }

  return (
    <div className="data-table-wrap">
      <div className="data-table-wrap__toolbar">
        <div className="data-table-wrap__toolbar-title">
          <h3>Onboarding &amp; Offboarding</h3>
          <span>{rows.filter((r) => !r.done).length} open of {rows.length}</span>
        </div>
        {isManager && (
          <select className="hr-select" value={filterEmployee} onChange={(e) => setFilterEmployee(e.target.value)}>
            <option value="">All employees</option>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        )}
        <button type="button" className="btn btn--primary btn--sm" onClick={openDrawer}>
          <PlusIcon /> Add Task
        </button>
      </div>
      <div className="data-table-wrap__scroll">
        <table className="data-table">
          <thead>
            <tr>
              {isManager && <th>Employee</th>}
              <th>Task</th>
              <th>Type</th>
              <th>Due</th>
              <th>Done</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                {isManager && <td className="data-table__primary">{employeeName(r.employeeId)}</td>}
                <td className={r.done ? 'data-table__muted' : 'data-table__primary'} style={r.done ? { textDecoration: 'line-through' } : undefined}>{r.title}</td>
                <td><Badge tone={r.type === 'Offboarding' ? 'danger' : 'soft'}>{r.type}</Badge></td>
                <td className="data-table__muted">{r.dueDate ? fmtDate(r.dueDate, { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}</td>
                <td>
                  <div className="hr-checkbox-cell">
                    <input type="checkbox" checked={!!r.done} onChange={() => toggle(r)} aria-label={`Mark ${r.title} done`} />
                  </div>
                </td>
                <td><button type="button" className="data-table__link hr-row-actions__delete" onClick={() => removeRow(r)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <div className="data-table__empty">No tasks yet.</div>}
      </div>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Add Task"
        footer={
          <>
            <button className="btn btn--ghost btn--block" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" form="onboarding-form" className="btn btn--primary btn--block" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          </>
        }
      >
        <form id="onboarding-form" onSubmit={submit} noValidate>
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
            <label>Task</label>
            <input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} placeholder="e.g. Issue laptop" />
          </div>
          <div className="field">
            <label>Type</label>
            <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}>
              {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Due Date</label>
            <input type="date" value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} />
          </div>
          {error && <p className="field__error">{error}</p>}
        </form>
      </Drawer>
    </div>
  )
}

export default HROnboarding
