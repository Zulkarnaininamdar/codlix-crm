import { useState } from 'react'
import Badge from '../../components/common/Badge.jsx'
import PageHeader from '../../components/common/PageHeader.jsx'
import { useApi } from '../../hooks/useApi.js'
import { useConfirm } from '../../components/common/ConfirmProvider.jsx'
import { api, ApiError } from '../../api/client.js'
import { Section, fmtDateTime } from './insightsHelpers.jsx'
import '../../components/common/PageHeader.css'
import '../../components/common/Button.css'
import '../../components/common/Form.css'
import './insights.css'

function SecretRow({ secret, onChanged }) {
  const [value, setValue] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const confirm = useConfirm()
  const isJson = secret.name === 'GA_SERVICE_ACCOUNT_JSON'

  async function save(e) {
    e.preventDefault()
    if (!value.trim()) {
      setError('Enter a value first.')
      return
    }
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
    if (!(await confirm({
      title: `Remove ${secret.name}?`,
      message: 'Features that need it will stop working until a new value is set.',
      confirmLabel: 'Remove',
      tone: 'danger',
    }))) return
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
    <div className="insights-secret">
      <div className="insights-secret__head">
        <div>
          <h4>{secret.name}</h4>
          <p>{secret.description}</p>
        </div>
        <Badge tone={secret.isSet ? 'dark' : 'outline'}>{secret.isSet ? 'Set' : 'Not set'}</Badge>
      </div>
      {secret.isSet && (
        <p className="insights-secret__meta">
          Last updated{secret.updatedBy ? ` by ${secret.updatedBy}` : ''}{secret.updatedAt ? ` on ${fmtDateTime(secret.updatedAt)}` : ''}
        </p>
      )}
      <form className="insights-secret__row" onSubmit={save}>
        {isJson ? (
          <textarea value={value} onChange={(e) => setValue(e.target.value)} placeholder="Paste the service account JSON here" />
        ) : (
          <input type="text" value={value} onChange={(e) => setValue(e.target.value)} placeholder={`New ${secret.name} value`} />
        )}
        <button type="submit" className="btn btn--primary btn--sm" disabled={saving}>
          {saving ? 'Saving…' : secret.isSet ? 'Replace' : 'Save'}
        </button>
        {secret.isSet && (
          <button type="button" className="btn btn--ghost btn--sm" disabled={saving} onClick={remove}>Remove</button>
        )}
      </form>
      {error && <p className="field__error">{error}</p>}
    </div>
  )
}

function InsightsIntegrations() {
  const ga = useApi('/analytics/status')
  const seoStatus = useApi('/seo/status')
  const secrets = useApi('/secrets')

  function refreshAll() {
    secrets.reload()
    ga.reload()
    seoStatus.reload()
  }

  return (
    <div className="insights-page">
      <PageHeader title="Integrations" subtitle="Connect Google Analytics, Search Console and PageSpeed Insights" />

      <Section title="Connection Status">
        <div className="insights-tiles">
          <div className="insights-tile">
            <p className="insights-tile__label">Google Analytics</p>
            <p className="insights-tile__value">{ga.data ? (ga.data.configured ? 'Connected' : 'Not connected') : '—'}</p>
          </div>
          <div className="insights-tile">
            <p className="insights-tile__label">Search Console</p>
            <p className="insights-tile__value">{seoStatus.data ? (seoStatus.data.searchConsoleConnected ? 'Connected' : 'Not connected') : '—'}</p>
          </div>
          <div className="insights-tile">
            <p className="insights-tile__label">PageSpeed API Key</p>
            <p className="insights-tile__value">{ga.data ? (ga.data.pagespeedApiKeySet ? 'Set' : 'Using shared quota') : '—'}</p>
          </div>
        </div>
        {ga.data?.serviceAccountEmail && (
          <p className="insights-note" style={{ textAlign: 'left', padding: 0 }}>
            Service account: <strong>{ga.data.serviceAccountEmail}</strong>. Add it as a Viewer in GA4 Admin → Property access
            management, and as a user in Search Console.
          </p>
        )}
        {seoStatus.data?.availableProperties?.length > 0 && (
          <p className="insights-note" style={{ textAlign: 'left', padding: 0 }}>
            Search Console properties the service account can see: {seoStatus.data.availableProperties.join(', ')}.
            {seoStatus.data.siteUrl && ` Using ${seoStatus.data.siteUrl}.`}
          </p>
        )}
      </Section>

      <Section
        title="API Keys"
        subtitle="Saved in the database, encrypted. A key saved here takes priority over the server's environment variable."
      >
        {secrets.loading && !secrets.data && <p className="insights-note">Loading…</p>}
        {secrets.error && <p className="insights-note">{secrets.error.message}</p>}
        {secrets.data?.map((s) => (
          <SecretRow key={s.name} secret={s} onChanged={refreshAll} />
        ))}
      </Section>
    </div>
  )
}

export default InsightsIntegrations
