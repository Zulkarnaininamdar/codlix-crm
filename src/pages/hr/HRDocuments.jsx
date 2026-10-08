import { useMemo, useState } from 'react'
import Badge from '../../components/common/Badge.jsx'
import Drawer from '../../components/common/Drawer.jsx'
import { useCrm } from '../../hooks/useCrm.js'
import { useAuth } from '../../auth/AuthContext.jsx'
import { useConfirm } from '../../components/common/ConfirmProvider.jsx'
import { PlusIcon } from '../../components/icons/Icons.jsx'
import { fmtDate } from '../insights/insightsHelpers.jsx'

const DOC_TYPES = ['Offer Letter', 'ID Proof', 'Contract', 'Certificate', 'Other']

function expiryTone(expiryDate) {
  if (!expiryDate) return 'neutral'
  const days = Math.round((new Date(expiryDate) - new Date(new Date().toDateString())) / 86400000)
  if (days < 0) return 'danger'
  if (days <= 30) return 'warning'
  return 'dark'
}

function HRDocuments({ employees, isManager }) {
  const { items, create, remove } = useCrm('employee-documents')
  const { user } = useAuth()
  const confirm = useConfirm()
  const [open, setOpen] = useState(false)
  const emptyForm = { employeeId: '', name: '', docType: 'Offer Letter', link: '', expiryDate: '', note: '' }
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const employeeName = (id) => employees.find((e) => e.id === id)?.name ?? id
  const rows = useMemo(() => [...items].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')), [items])

  function openDrawer() {
    setForm({ ...emptyForm, employeeId: isManager ? '' : user?.employeeId || '' })
    setError('')
    setOpen(true)
  }

  async function submit(e) {
    e.preventDefault()
    if (!form.employeeId || !form.name.trim()) {
      setError('Employee and document name are required.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await create({ ...form, name: form.name.trim(), assignedTo: isManager ? form.employeeId : undefined })
      setOpen(false)
    } catch (err) {
      setError(err.message || 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  async function removeRow(row) {
    if (!(await confirm({ title: `Delete ${row.name}?`, message: 'This cannot be undone.', confirmLabel: 'Delete', tone: 'danger' }))) return
    await remove(row.id)
  }

  return (
    <div className="data-table-wrap">
      <div className="data-table-wrap__toolbar">
        <div className="data-table-wrap__toolbar-title">
          <h3>Documents</h3>
          <span>{rows.length} document{rows.length === 1 ? '' : 's'}</span>
        </div>
        <button type="button" className="btn btn--primary btn--sm" onClick={openDrawer}>
          <PlusIcon /> Add Document
        </button>
      </div>
      <div className="data-table-wrap__scroll">
        <table className="data-table">
          <thead>
            <tr>
              {isManager && <th>Employee</th>}
              <th>Document</th>
              <th>Type</th>
              <th>Expiry</th>
              <th>Link</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                {isManager && <td className="data-table__primary">{employeeName(r.employeeId)}</td>}
                <td>
                  <p className="data-table__primary">{r.name}</p>
                  {r.note && <p className="data-table__secondary">{r.note}</p>}
                </td>
                <td className="data-table__muted">{r.docType}</td>
                <td>{r.expiryDate ? <Badge tone={expiryTone(r.expiryDate)}>{fmtDate(r.expiryDate, { year: 'numeric', month: 'short', day: 'numeric' })}</Badge> : <span className="data-table__muted">—</span>}</td>
                <td>{r.link ? <a href={r.link} target="_blank" rel="noreferrer" className="data-table__link">Open</a> : <span className="data-table__muted">—</span>}</td>
                <td><button type="button" className="data-table__link hr-row-actions__delete" onClick={() => removeRow(r)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <div className="data-table__empty">No documents yet.</div>}
      </div>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Add Document"
        footer={
          <>
            <button className="btn btn--ghost btn--block" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" form="document-form" className="btn btn--primary btn--block" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          </>
        }
      >
        <form id="document-form" onSubmit={submit} noValidate>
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
            <label>Document Name</label>
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Aadhaar Card" />
          </div>
          <div className="field">
            <label>Type</label>
            <select value={form.docType} onChange={(e) => setForm((p) => ({ ...p, docType: e.target.value }))}>
              {DOC_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Link</label>
            <input value={form.link} onChange={(e) => setForm((p) => ({ ...p, link: e.target.value }))} placeholder="Google Drive / file link" />
          </div>
          <div className="field">
            <label>Expiry Date</label>
            <input type="date" value={form.expiryDate} onChange={(e) => setForm((p) => ({ ...p, expiryDate: e.target.value }))} />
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

export default HRDocuments
