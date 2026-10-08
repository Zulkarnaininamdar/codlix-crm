import { useMemo, useState } from 'react'
import Badge from '../../components/common/Badge.jsx'
import Drawer from '../../components/common/Drawer.jsx'
import { useCrm } from '../../hooks/useCrm.js'
import { useAuth } from '../../auth/AuthContext.jsx'
import { useConfirm } from '../../components/common/ConfirmProvider.jsx'
import { PlusIcon } from '../../components/icons/Icons.jsx'

const STATUSES = ['Draft', 'In Review', 'Completed']
const TONE = { Draft: 'neutral', 'In Review': 'warning', Completed: 'dark' }
const RATINGS = ['', '1', '2', '3', '4', '5']

function currentQuarter() {
  const d = new Date()
  return `${d.getFullYear()}-Q${Math.floor(d.getMonth() / 3) + 1}`
}

function HRPerformance({ employees, isManager }) {
  const { items, create, update, remove } = useCrm('performance-reviews')
  const { user } = useAuth()
  const confirm = useConfirm()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const emptyForm = { employeeId: '', period: currentQuarter(), goals: '', selfRating: '', managerRating: '', managerComments: '', status: 'Draft' }
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const employeeName = (id) => employees.find((e) => e.id === id)?.name ?? id
  const rows = useMemo(() => [...items].sort((a, b) => (b.period || '').localeCompare(a.period || '')), [items])

  function openNew() {
    setEditing(null)
    setForm({ ...emptyForm, employeeId: isManager ? '' : user?.employeeId || '' })
    setError('')
    setOpen(true)
  }

  function openEdit(row) {
    setEditing(row)
    setForm({
      employeeId: row.employeeId, period: row.period, goals: row.goals || '',
      selfRating: row.selfRating || '', managerRating: row.managerRating || '',
      managerComments: row.managerComments || '', status: row.status || 'Draft',
    })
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
      if (editing) await update(editing.id, form)
      else await create({ ...form, assignedTo: isManager ? form.employeeId : undefined })
      setOpen(false)
    } catch (err) {
      setError(err.message || 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  async function removeRow(row) {
    if (!(await confirm({ title: 'Delete this review?', message: 'This cannot be undone.', confirmLabel: 'Delete', tone: 'danger' }))) return
    await remove(row.id)
  }

  return (
    <div className="data-table-wrap">
      <div className="data-table-wrap__toolbar">
        <div className="data-table-wrap__toolbar-title">
          <h3>Performance Reviews</h3>
          <span>{rows.length} review{rows.length === 1 ? '' : 's'}</span>
        </div>
        <button type="button" className="btn btn--primary btn--sm" onClick={openNew}>
          <PlusIcon /> {isManager ? 'Add Review' : 'Add Self-Review'}
        </button>
      </div>
      <div className="data-table-wrap__scroll">
        <table className="data-table">
          <thead>
            <tr>
              {isManager && <th>Employee</th>}
              <th>Period</th>
              <th>Self Rating</th>
              <th>Manager Rating</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="is-clickable" onClick={() => openEdit(r)}>
                {isManager && <td className="data-table__primary">{employeeName(r.employeeId)}</td>}
                <td className="data-table__muted">{r.period}</td>
                <td className="data-table__muted">{r.selfRating || '—'}</td>
                <td className="data-table__muted">{r.managerRating || '—'}</td>
                <td><Badge tone={TONE[r.status] ?? 'neutral'}>{r.status}</Badge></td>
                <td onClick={(e) => e.stopPropagation()}>
                  <button type="button" className="data-table__link hr-row-actions__delete" onClick={() => removeRow(r)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <div className="data-table__empty">No reviews yet.</div>}
      </div>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Review: ${employeeName(editing.employeeId)}` : 'Add Review'}
        footer={
          <>
            <button className="btn btn--ghost btn--block" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" form="review-form" className="btn btn--primary btn--block" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          </>
        }
      >
        <form id="review-form" onSubmit={submit} noValidate>
          {isManager && !editing && (
            <div className="field">
              <label>Employee</label>
              <select value={form.employeeId} onChange={(e) => setForm((p) => ({ ...p, employeeId: e.target.value }))}>
                <option value="">Select employee</option>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
          )}
          <div className="field">
            <label>Period</label>
            <input value={form.period} onChange={(e) => setForm((p) => ({ ...p, period: e.target.value }))} placeholder="e.g. 2026-Q4" />
          </div>
          <div className="field">
            <label>Goals</label>
            <textarea value={form.goals} onChange={(e) => setForm((p) => ({ ...p, goals: e.target.value }))} placeholder="One goal per line" />
          </div>
          <div className="field">
            <label>Self Rating (1-5)</label>
            <select value={form.selfRating} onChange={(e) => setForm((p) => ({ ...p, selfRating: e.target.value }))}>
              {RATINGS.map((r) => <option key={r} value={r}>{r || '—'}</option>)}
            </select>
          </div>
          {isManager && (
            <>
              <div className="field">
                <label>Manager Rating (1-5)</label>
                <select value={form.managerRating} onChange={(e) => setForm((p) => ({ ...p, managerRating: e.target.value }))}>
                  {RATINGS.map((r) => <option key={r} value={r}>{r || '—'}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Manager Comments</label>
                <textarea value={form.managerComments} onChange={(e) => setForm((p) => ({ ...p, managerComments: e.target.value }))} />
              </div>
              <div className="field">
                <label>Status</label>
                <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}>
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </>
          )}
          {error && <p className="field__error">{error}</p>}
        </form>
      </Drawer>
    </div>
  )
}

export default HRPerformance
