import { useState } from 'react'
import Modal from '../../components/common/Modal.jsx'
import { api, ApiError } from '../../api/client.js'
import { OUTCOMES } from './callingHelpers.js'

const emptyForm = { outcome: '', notes: '', followUpDate: '', durationMinutes: '' }

function LogCallModal({ open, onClose, lead, onLogged }) {
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (k, v) => setForm((prev) => ({ ...prev, [k]: v }))

  async function save(e) {
    e.preventDefault()
    if (!form.outcome) {
      setError('Select how the call went.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await api('/calling/calls', {
        method: 'POST',
        body: {
          leadId: lead.id,
          outcome: form.outcome,
          notes: form.notes,
          followUpDate: form.followUpDate || null,
          durationSeconds: form.durationMinutes ? Math.round(Number(form.durationMinutes) * 60) : null,
        },
      })
      setForm(emptyForm)
      onLogged()
      onClose()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not log this call.')
    } finally {
      setSaving(false)
    }
  }

  function handleClose() {
    setForm(emptyForm)
    setError('')
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={lead ? `Log call · ${lead.company}` : 'Log call'}
      footer={
        <button type="submit" form="log-call-form" className="btn btn--primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
      }
    >
      <form id="log-call-form" onSubmit={save} className="field" style={{ gap: '0.9rem' }}>
        <label className="field">
          <span>Call outcome</span>
          <select value={form.outcome} onChange={(e) => set('outcome', e.target.value)}>
            <option value="">Select…</option>
            {OUTCOMES.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Call duration (minutes, optional)</span>
          <input type="number" min={0} step="0.5" value={form.durationMinutes} onChange={(e) => set('durationMinutes', e.target.value)} />
        </label>
        <label className="field">
          <span>Follow-up date (optional)</span>
          <input type="date" value={form.followUpDate} onChange={(e) => set('followUpDate', e.target.value)} />
        </label>
        <label className="field">
          <span>Notes</span>
          <textarea rows={3} value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="What was discussed…" />
        </label>
        {error && <p className="field__error">{error}</p>}
      </form>
    </Modal>
  )
}

export default LogCallModal
