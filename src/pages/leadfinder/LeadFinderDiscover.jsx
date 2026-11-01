import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader.jsx'
import AddNicheModal from './AddNicheModal.jsx'
import { COUNTRIES, INDIA_STATES, MAJOR_INDIAN_CITIES } from './geoData.js'
import { useApi } from '../../hooks/useApi.js'
import { useAuth } from '../../auth/AuthContext.jsx'
import { api, apiUpload, ApiError } from '../../api/client.js'
import { DownloadIcon, SearchIcon } from '../../components/icons/Icons.jsx'
import '../../components/common/PageHeader.css'
import '../../components/common/Button.css'
import '../../components/common/Form.css'
import '../../components/common/Modal.css'
import './leadfinder.css'

const WEBSITE_FILTERS = [
  { value: 'any', label: 'Any website status' },
  { value: 'has_website', label: 'Has a website' },
  { value: 'no_website', label: 'No website found' },
]
const ACTIVITY_FILTERS = [
  { value: 'any', label: 'Any business activity' },
  { value: 'active', label: 'Confirmed active/operational' },
]

const emptyForm = {
  niche: '', country: 'India', state: '', city: '', service: '',
  maxResults: 20, minScore: 0, websiteStatusFilter: 'any', businessActivityFilter: 'any',
}

function JobProgress({ job }) {
  if (!job) return null
  const p = job.progress || {}
  const pct = p.total ? Math.min(100, Math.round((p.processed / p.total) * 100)) : job.status === 'completed' ? 100 : 0
  const statusLabel = {
    queued: 'Queued…', running: 'Searching and qualifying businesses…', completed: 'Completed',
    failed: 'Failed', cancelled: 'Cancelled', partial: 'Completed with some errors',
  }[job.status] || job.status

  return (
    <div className="leadfinder-job">
      <div className="leadfinder-job__head">
        <strong>{statusLabel}</strong>
        {(job.status === 'queued' || job.status === 'running') && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={job.onCancel}>Cancel</button>
        )}
      </div>
      <div className="leadfinder-job__bar"><div className="leadfinder-job__bar-fill" style={{ width: `${pct}%` }} /></div>
      <div className="leadfinder-job__counts">
        <span>Discovered: {p.discovered ?? 0}</span>
        <span>Inserted: {p.inserted ?? 0}</span>
        <span>Duplicates: {p.duplicates ?? 0}</span>
        <span>Filtered: {p.filtered ?? 0}</span>
        <span>Below score: {p.belowThreshold ?? 0}</span>
      </div>
      {job.error && <p className="leadfinder-note leadfinder-note--error">{job.error}</p>}
    </div>
  )
}

function LeadFinderDiscover() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const isManager = user?.role === 'sales-manager'
  const niches = useApi('/crm/leadgen-niches')
  const providerStatus = useApi('/leadgen/providers/status')
  const [form, setForm] = useState(emptyForm)
  const [job, setJob] = useState(null)
  const [starting, setStarting] = useState(false)
  const [formError, setFormError] = useState('')
  const [nicheModalOpen, setNicheModalOpen] = useState(false)
  const [importResult, setImportResult] = useState(null)
  const [importError, setImportError] = useState('')
  const [importing, setImporting] = useState(false)
  const fileInputRef = useRef(null)
  const pollRef = useRef(null)

  const set = (k, v) => setForm((prev) => ({ ...prev, [k]: v }))
  const configured = providerStatus.data?.googlePlaces?.configured

  useEffect(() => () => clearInterval(pollRef.current), [])

  function pollJob(jobId) {
    clearInterval(pollRef.current)
    pollRef.current = setInterval(async () => {
      try {
        const latest = await api(`/leadgen/jobs/${jobId}`)
        setJob(latest)
        if (!['queued', 'running'].includes(latest.status)) clearInterval(pollRef.current)
      } catch {
        clearInterval(pollRef.current)
      }
    }, 1500)
  }

  async function startDiscovery(e) {
    e.preventDefault()
    setFormError('')
    if (!form.niche) { setFormError('Choose a niche first.'); return }
    setStarting(true)
    try {
      const created = await api('/leadgen/discover', {
        method: 'POST',
        body: { ...form, maxResults: Number(form.maxResults), minScore: Number(form.minScore) },
      })
      setJob(created)
      pollJob(created.id)
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not start the search.')
    } finally {
      setStarting(false)
    }
  }

  async function cancelJob() {
    if (!job) return
    try {
      const updated = await api(`/leadgen/jobs/${job.id}/cancel`, { method: 'POST' })
      setJob(updated)
    } catch { /* ignore */ }
  }

  async function handleImport(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setImporting(true)
    setImportError('')
    setImportResult(null)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const result = await apiUpload('/leadgen/leads/import', formData)
      setImportResult(result)
    } catch (err) {
      setImportError(err instanceof ApiError ? err.message : 'Could not import the file.')
    } finally {
      setImporting(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <div className="leadfinder-page">
      <PageHeader title="Discover Leads" subtitle="Search for qualified businesses by niche, location and service" />

      {providerStatus.data && !configured && (
        <p className="leadfinder-note leadfinder-note--warning">
          Google Places is not configured yet, so live discovery is disabled. Add a key in Settings, or import a CSV below.
        </p>
      )}

      <form className="leadfinder-card" onSubmit={startDiscovery}>
        <h3>Search criteria</h3>
        <div className="leadfinder-form-grid">
          <label className="field">
            <span>Niche</span>
            <select value={form.niche} onChange={(e) => set('niche', e.target.value)}>
              <option value="">Select a niche…</option>
              {(niches.data || []).map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
            </select>
          </label>
          {isManager && (
            <div className="field">
              <span>&nbsp;</span>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setNicheModalOpen(true)}>+ Add custom niche</button>
            </div>
          )}
          <label className="field">
            <span>Target service</span>
            <input value={form.service} onChange={(e) => set('service', e.target.value)} placeholder="e.g. Website Development" />
          </label>
          <label className="field">
            <span>Country</span>
            <select value={form.country} onChange={(e) => setForm((prev) => ({ ...prev, country: e.target.value, state: '' }))}>
              {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="field">
            <span>State</span>
            {form.country === 'India' ? (
              <select value={form.state} onChange={(e) => set('state', e.target.value)}>
                <option value="">Select a state…</option>
                {INDIA_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            ) : (
              <input value={form.state} onChange={(e) => set('state', e.target.value)} placeholder="e.g. California" />
            )}
          </label>
          <label className="field">
            <span>City</span>
            <input value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="e.g. Navi Mumbai" list="leadfinder-city-suggestions" />
            <datalist id="leadfinder-city-suggestions">
              {MAJOR_INDIAN_CITIES.map((c) => <option key={c} value={c} />)}
            </datalist>
          </label>
          <label className="field">
            <span>Maximum results</span>
            <input type="number" min={1} max={100} value={form.maxResults} onChange={(e) => set('maxResults', e.target.value)} />
          </label>
          <label className="field">
            <span>Minimum qualification score</span>
            <input type="number" min={0} max={100} value={form.minScore} onChange={(e) => set('minScore', e.target.value)} />
          </label>
          <label className="field">
            <span>Website status</span>
            <select value={form.websiteStatusFilter} onChange={(e) => set('websiteStatusFilter', e.target.value)}>
              {WEBSITE_FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Business activity</span>
            <select value={form.businessActivityFilter} onChange={(e) => set('businessActivityFilter', e.target.value)}>
              {ACTIVITY_FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </label>
        </div>
        {formError && <p className="field__error">{formError}</p>}
        <div className="leadfinder-actions">
          <button type="submit" className="btn btn--primary" disabled={starting || !configured}>
            <SearchIcon /> {starting ? 'Starting…' : 'Search'}
          </button>
          {job && <button type="button" className="btn btn--secondary" onClick={() => navigate('/leadfinder/leads')}>View results</button>}
        </div>
      </form>

      {job && (
        <div className="leadfinder-card">
          <h3>Discovery progress</h3>
          <JobProgress job={{ ...job, onCancel: cancelJob }} />
        </div>
      )}

      <div className="leadfinder-card">
        <h3>Or import leads you already collected</h3>
        <p>CSV columns: Business Name (required), Website, Phone, Email, Address, City, State, Country, Niche, Service, Notes.</p>
        <div className="leadfinder-actions">
          <input ref={fileInputRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={handleImport} />
          <button type="button" className="btn btn--secondary" disabled={importing} onClick={() => fileInputRef.current?.click()}>
            <DownloadIcon /> {importing ? 'Importing…' : 'Import CSV'}
          </button>
        </div>
        {importError && <p className="field__error">{importError}</p>}
        {importResult && (
          <p className="leadfinder-note">
            Imported {importResult.imported}, skipped {importResult.duplicates} duplicate(s)
            {importResult.errors.length > 0 && `, ${importResult.errors.length} row error(s)`}.
          </p>
        )}
      </div>

      <AddNicheModal open={nicheModalOpen} onClose={() => setNicheModalOpen(false)} onCreated={(n) => { niches.reload(); set('niche', n.id) }} />
    </div>
  )
}

export default LeadFinderDiscover
