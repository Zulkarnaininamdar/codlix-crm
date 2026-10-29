import { useState } from 'react'
import Modal from '../../components/common/Modal.jsx'
import { api, ApiError } from '../../api/client.js'

function AddNicheModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', keywords: '', exclusionKeywords: '', services: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (k, v) => setForm((prev) => ({ ...prev, [k]: v }))

  async function save(e) {
    e.preventDefault()
    if (!form.name.trim()) { setError('Give the niche a name.'); return }
    setSaving(true)
    setError('')
    try {
      const created = await api('/crm/leadgen-niches', {
        method: 'POST',
        body: {
          name: form.name.trim(),
          isCustom: true,
          active: true,
          keywords: form.keywords.split(',').map((s) => s.trim()).filter(Boolean),
          exclusionKeywords: form.exclusionKeywords.split(',').map((s) => s.trim()).filter(Boolean),
          services: form.services.split(',').map((s) => s.trim()).filter(Boolean),
        },
      })
      onCreated(created)
      setForm({ name: '', keywords: '', exclusionKeywords: '', services: '' })
      onClose()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create the niche.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add a custom niche" footer={
      <button type="submit" form="add-niche-form" className="btn btn--primary" disabled={saving}>
        {saving ? 'Saving…' : 'Add niche'}
      </button>
    }>
      <form id="add-niche-form" onSubmit={save} className="leadfinder-form-grid">
        <label className="field field--wide">
          <span>Niche name</span>
          <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Yoga Studios" />
        </label>
        <label className="field field--wide">
          <span>Keywords (comma-separated)</span>
          <input value={form.keywords} onChange={(e) => set('keywords', e.target.value)} placeholder="yoga studio, yoga centre" />
        </label>
        <label className="field field--wide">
          <span>Exclusion keywords (comma-separated)</span>
          <input value={form.exclusionKeywords} onChange={(e) => set('exclusionKeywords', e.target.value)} placeholder="yoga mat store" />
        </label>
        <label className="field field--wide">
          <span>Relevant services (comma-separated)</span>
          <input value={form.services} onChange={(e) => set('services', e.target.value)} placeholder="Website Development, Booking System" />
        </label>
        {error && <p className="field__error">{error}</p>}
      </form>
    </Modal>
  )
}

export default AddNicheModal
