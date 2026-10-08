import { useMemo, useState } from 'react'
import Drawer from '../../components/common/Drawer.jsx'
import { useCrm } from '../../hooks/useCrm.js'
import { useConfirm } from '../../components/common/ConfirmProvider.jsx'
import { PlusIcon } from '../../components/icons/Icons.jsx'
import { fmtDateTime } from '../insights/insightsHelpers.jsx'

function HRAnnouncements({ isManager }) {
  const { items, create, remove } = useCrm('announcements')
  const confirm = useConfirm()
  const [open, setOpen] = useState(false)
  const emptyForm = { title: '', body: '', pinned: false }
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const rows = useMemo(
    () => [...items].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || (b.createdAt || '').localeCompare(a.createdAt || '')),
    [items]
  )

  async function submit(e) {
    e.preventDefault()
    if (!form.title.trim() || !form.body.trim()) {
      setError('Title and message are required.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await create({ ...form, title: form.title.trim(), body: form.body.trim() })
      setOpen(false)
      setForm(emptyForm)
    } catch (err) {
      setError(err.message || 'Could not post.')
    } finally {
      setSaving(false)
    }
  }

  async function removeRow(row) {
    if (!(await confirm({ title: `Delete "${row.title}"?`, message: 'This cannot be undone.', confirmLabel: 'Delete', tone: 'danger' }))) return
    await remove(row.id)
  }

  return (
    <>
      {isManager && (
        <div className="insights-toolbar">
          <p className="insights-note" style={{ padding: 0 }}>Visible to everyone in Sales.</p>
          <button type="button" className="btn btn--primary btn--sm" onClick={() => setOpen(true)}>
            <PlusIcon /> Post Announcement
          </button>
        </div>
      )}
      {rows.length === 0 ? (
        <p className="insights-note">No announcements yet.</p>
      ) : (
        rows.map((r) => (
          <div key={r.id} className={`hr-announcement${r.pinned ? ' hr-announcement--pinned' : ''}`}>
            <div className="hr-announcement__head">
              <h4>{r.pinned ? '📌 ' : ''}{r.title}</h4>
              {isManager && <button type="button" className="data-table__link hr-row-actions__delete" onClick={() => removeRow(r)}>Delete</button>}
            </div>
            <p className="hr-announcement__body">{r.body}</p>
            <p className="hr-announcement__meta">{fmtDateTime(r.createdAt)}</p>
          </div>
        ))
      )}

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Post Announcement"
        footer={
          <>
            <button className="btn btn--ghost btn--block" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" form="announcement-form" className="btn btn--primary btn--block" disabled={saving}>{saving ? 'Posting…' : 'Post'}</button>
          </>
        }
      >
        <form id="announcement-form" onSubmit={submit} noValidate>
          <div className="field">
            <label>Title</label>
            <input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
          </div>
          <div className="field">
            <label>Message</label>
            <textarea value={form.body} onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))} />
          </div>
          <div className="field">
            <label>
              <input type="checkbox" checked={form.pinned} onChange={(e) => setForm((p) => ({ ...p, pinned: e.target.checked }))} style={{ width: 'auto', marginRight: '0.5rem' }} />
              Pin to top
            </label>
          </div>
          {error && <p className="field__error">{error}</p>}
        </form>
      </Drawer>
    </>
  )
}

export default HRAnnouncements
