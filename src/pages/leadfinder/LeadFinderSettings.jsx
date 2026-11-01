import { useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import Badge from '../../components/common/Badge.jsx'
import AddNicheModal from './AddNicheModal.jsx'
import { useApi } from '../../hooks/useApi.js'
import { useConfirm } from '../../components/common/ConfirmProvider.jsx'
import { api, ApiError } from '../../api/client.js'
import { fmtDateTime } from './leadfinderHelpers.jsx'
import '../../components/common/PageHeader.css'
import '../../components/common/Button.css'
import '../../components/common/Form.css'
import '../../components/common/Modal.css'
import '../../components/common/Badge.css'
import './leadfinder.css'

const PROVIDER_LABELS = {
  GOOGLE_PLACES_API_KEY: 'Google Places API Key',
  HUNTER_API_KEY: 'Hunter.io API Key',
}

/** A provider key, saved encrypted via /api/secrets - same pattern as the social media and
 * website-insights API key settings. */
function ProviderKeyRow({ secret, onChanged }) {
  const [value, setValue] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const confirm = useConfirm()

  async function save(e) {
    e.preventDefault()
    if (!value.trim()) { setError('Enter a value first.'); return }
    setSaving(true)
    setError('')
    try {
      await api(`/secrets/${encodeURIComponent(secret.name)}`, { method: 'PUT', body: { value } })
      setValue('')
      onChanged()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!(await confirm({ title: `Remove ${secret.name}?`, message: 'Live discovery will stop working until a new key is set.', confirmLabel: 'Remove', tone: 'danger' }))) return
    setSaving(true)
    setError('')
    try {
      await api(`/secrets/${encodeURIComponent(secret.name)}`, { method: 'DELETE' })
      onChanged()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not remove.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="leadfinder-secret">
      <div className="leadfinder-secret__head">
        <div>
          <h4>{PROVIDER_LABELS[secret.name] || secret.name}</h4>
          <p>{secret.description}</p>
        </div>
        <Badge tone={secret.isSet ? 'dark' : 'outline'}>{secret.isSet ? 'Set' : 'Not set'}</Badge>
      </div>
      {secret.isSet && (
        <p className="leadfinder-note">Last updated{secret.updatedBy ? ` by ${secret.updatedBy}` : ''}{secret.updatedAt ? ` on ${fmtDateTime(secret.updatedAt)}` : ''}</p>
      )}
      <form className="leadfinder-secret__row" onSubmit={save}>
        <input type="password" value={value} onChange={(e) => setValue(e.target.value)} placeholder={secret.name === 'HUNTER_API_KEY' ? 'Hunter.io API key…' : 'AIza…'} autoComplete="off" />
        <button type="submit" className="btn btn--primary btn--sm" disabled={saving}>{saving ? 'Saving…' : secret.isSet ? 'Replace' : 'Save'}</button>
        {secret.isSet && <button type="button" className="btn btn--ghost btn--sm" disabled={saving} onClick={remove}>Remove</button>}
      </form>
      {error && <p className="field__error">{error}</p>}
    </div>
  )
}

function NicheCard({ niche }) {
  return (
    <div className="leadfinder-settings-niche">
      <div className="leadfinder-settings-niche__head">
        <h4>{niche.name}</h4>
        {niche.isCustom && <Badge tone="outline">Custom</Badge>}
      </div>
      <div className="leadfinder-chips">
        {(niche.keywords || []).map((k) => <Badge key={k} tone="soft">{k}</Badge>)}
      </div>
      {niche.exclusionKeywords?.length > 0 && (
        <p className="leadfinder-note">Excludes: {niche.exclusionKeywords.join(', ')}</p>
      )}
      {niche.services?.length > 0 && <p className="leadfinder-note">Services: {niche.services.join(', ')}</p>}
      {niche.needSignals?.length > 0 && (
        <p className="leadfinder-note">Checked for service need: {niche.needSignals.join('; ')}</p>
      )}
    </div>
  )
}

function LeadFinderSettings() {
  const niches = useApi('/crm/leadgen-niches')
  const secrets = useApi('/secrets')
  const [nicheModalOpen, setNicheModalOpen] = useState(false)
  const googlePlaces = secrets.data?.find((s) => s.name === 'GOOGLE_PLACES_API_KEY')
  const hunter = secrets.data?.find((s) => s.name === 'HUNTER_API_KEY')

  return (
    <div className="leadfinder-page">
      <PageHeader title="Lead Finder Settings" subtitle="Provider setup and the niche qualification rulebook" />

      <div className="leadfinder-card">
        <h3>Discovery provider</h3>
        <p>Saved in the database, encrypted. A key saved here takes priority over the server's environment variable.</p>
        {secrets.loading && !secrets.data && <p className="leadfinder-note">Loading…</p>}
        {secrets.error && <p className="leadfinder-note leadfinder-note--error">{secrets.error.message}</p>}
        {googlePlaces && <ProviderKeyRow secret={googlePlaces} onChanged={secrets.reload} />}
      </div>

      <div className="leadfinder-card">
        <h3>Decision-maker contact finder (optional)</h3>
        <p>
          Adds a "Find decision-maker contact" button on each lead that looks up publicly listed
          professional emails for that business's domain via Hunter.io. Not required - Lead Finder
          works fully without it, just with less contact detail in category E of the score.
        </p>
        {hunter && <ProviderKeyRow secret={hunter} onChanged={secrets.reload} />}
      </div>

      <div className="leadfinder-card">
        <div className="leadfinder-job__head">
          <h3>Niche qualification rulebook</h3>
          <button type="button" className="btn btn--secondary btn--sm" onClick={() => setNicheModalOpen(true)}>+ Add custom niche</button>
        </div>
        <p>
          Scoring weights (Niche fit 20, Service need 25, Website opportunity 20, Public activity 10,
          Decision-maker 10, Buying intent 15) are fixed so scores stay comparable across niches; the
          keywords and checklists below are what each niche actually scores on.
        </p>
        {niches.loading && !niches.data && <p className="leadfinder-note">Loading…</p>}
        {(niches.data || []).map((n) => <NicheCard key={n.id} niche={n} />)}
      </div>

      <AddNicheModal open={nicheModalOpen} onClose={() => setNicheModalOpen(false)} onCreated={() => niches.reload()} />
    </div>
  )
}

export default LeadFinderSettings
