import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader.jsx'
import Badge from '../../components/common/Badge.jsx'
import Modal from '../../components/common/Modal.jsx'
import { useApi } from '../../hooks/useApi.js'
import { useConfirm } from '../../components/common/ConfirmProvider.jsx'
import { api, ApiError } from '../../api/client.js'
import { ScorePill, CATEGORY_TONE, CONFIDENCE_TONE, fmtDateTime } from './leadfinderHelpers.jsx'
import { RefreshIcon, GlobeIcon, PhoneIcon, MailIcon, MapPinIcon, SendIcon } from '../../components/icons/Icons.jsx'
import '../../components/common/PageHeader.css'
import '../../components/common/Button.css'
import '../../components/common/Form.css'
import '../../components/common/Modal.css'
import '../../components/common/Badge.css'
import './leadfinder.css'

const STATUSES = ['New', 'Researched', 'Contacted', 'Replied', 'Qualified', 'Meeting Scheduled', 'Proposal Sent', 'Negotiation', 'Won', 'Lost', 'Nurture']

function errorText(err) {
  return err instanceof ApiError ? err.message : 'Something went wrong.'
}

function AuditPanel({ audits, lead, onAudit, auditing }) {
  const latest = audits?.[0]
  return (
    <div className="leadfinder-card">
      <div className="leadfinder-job__head">
        <h3>Website audit</h3>
        <button type="button" className="btn btn--secondary btn--sm" disabled={auditing || !lead.website} onClick={onAudit}>
          <RefreshIcon /> {auditing ? 'Auditing…' : 'Run audit now'}
        </button>
      </div>
      {!lead.website && <p className="leadfinder-note">No website found in the available source for this lead.</p>}
      {lead.website && !latest && <p className="leadfinder-note">Not audited yet. Click "Run audit now".</p>}
      {latest && (
        <>
          <p className="leadfinder-note">Checked {fmtDateTime(latest.checkedAt)} · {latest.note || 'No issues noted.'}</p>
          <div className="leadfinder-form-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
            {[
              ['HTTPS', latest.hasHttps], ['Mobile viewport', latest.hasMobileViewport],
              ['Page title', latest.hasTitle], ['Meta description', latest.hasMetaDescription],
              ['Contact form', latest.hasContactForm], ['Phone/WhatsApp link', latest.hasPhoneOrWhatsapp],
              ['Portfolio/catalogue', latest.hasPortfolioSignal], [`Broken links: ${latest.brokenLinksCount ?? 0}`, latest.brokenLinksCount === 0],
            ].map(([label, ok]) => (
              <Badge key={label} tone={ok ? 'dark' : 'outline'}>{label}</Badge>
            ))}
          </div>
          <div className="leadfinder-kv">
            <span className="kv-label">Platform</span><p>{latest.cms || 'Not detected (likely custom-built)'}</p>
            <span className="kv-label">Domain age</span><p>{latest.domainAgeYears != null ? `${latest.domainAgeYears} years` : 'Unknown'}</p>
            <span className="kv-label">Social links found</span><p>{latest.socialLinks?.length ? latest.socialLinks.join(', ') : 'None found on the page'}</p>
            {latest.pagespeed && (
              <>
                <span className="kv-label">PageSpeed</span>
                <p>
                  Performance {latest.pagespeed.performance ?? '—'}/100 · SEO {latest.pagespeed.seo ?? '—'}/100
                  {latest.pagespeed.topOpportunities?.length > 0 && ` · Top fix: ${latest.pagespeed.topOpportunities[0]}`}
                </p>
              </>
            )}
          </div>
        </>
      )}
    </div>
  )
}

function ScoreBreakdown({ lead, onRecalc, recalculating }) {
  return (
    <div className="leadfinder-card">
      <div className="leadfinder-job__head">
        <h3>Qualification score</h3>
        <button type="button" className="btn btn--secondary btn--sm" disabled={recalculating} onClick={onRecalc}>
          <RefreshIcon /> {recalculating ? 'Recalculating…' : 'Recalculate'}
        </button>
      </div>
      <div className="leadfinder-job__head">
        <ScorePill score={lead.qualificationScore} />
        <Badge tone={CATEGORY_TONE[lead.scoreCategory] || 'neutral'}>{lead.scoreCategory || 'Not scored'}</Badge>
        <Badge tone={CONFIDENCE_TONE[lead.scoreConfidence] || 'neutral'}>{lead.scoreConfidence || 'low'} confidence</Badge>
      </div>
      <div className="leadfinder-breakdown">
        {(lead.scoreBreakdown || []).map((item) => (
          <div key={item.key} className="leadfinder-criterion">
            <div className="leadfinder-criterion__head">
              <span>{item.criterion}</span>
              <span>{item.points} / {item.max}</span>
            </div>
            <p>{item.evidence}</p>
            <p style={{ fontStyle: 'italic' }}>{item.reason}</p>
          </div>
        ))}
      </div>
      {lead.missingData?.length > 0 && (
        <p className="leadfinder-note leadfinder-note--warning">Missing information: {lead.missingData.join(', ')}</p>
      )}
    </div>
  )
}

function QualifyForm({ lead, onSave, saving }) {
  const [form, setForm] = useState({
    problemIdentified: lead.problemIdentified || '',
    serviceRequired: lead.serviceRequired || lead.service || '',
    budgetRange: lead.budgetRange || '',
    timeline: lead.timeline || '',
    decisionMakerName: lead.decisionMakerName || '',
    decisionMakerVerified: Boolean(lead.decisionMakerVerified),
    contactStatus: lead.contactStatus || '',
    lastInteractionDate: lead.lastInteractionDate || '',
    nextFollowUpDate: lead.nextFollowUpDate || '',
    salesRep: lead.salesRep || '',
    notes: lead.notes || '',
    buyingIntentConfirmed: Boolean(lead.buyingIntentConfirmed),
    status: lead.status || 'New',
  })
  const set = (k, v) => setForm((prev) => ({ ...prev, [k]: v }))

  return (
    <div className="leadfinder-card">
      <h3>Qualify this lead</h3>
      <p>Buying intent only moves the score once you confirm it here, from a real conversation - never automatically.</p>
      <form className="leadfinder-form-grid" onSubmit={(e) => { e.preventDefault(); onSave(form) }}>
        <label className="field">
          <span>Status</span>
          <select value={form.status} onChange={(e) => set('status', e.target.value)}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Sales rep</span>
          <input value={form.salesRep} onChange={(e) => set('salesRep', e.target.value)} />
        </label>
        <label className="field">
          <span>Contact status</span>
          <input value={form.contactStatus} onChange={(e) => set('contactStatus', e.target.value)} placeholder="e.g. Spoke to owner" />
        </label>
        <label className="field field--wide">
          <span>Business problem identified</span>
          <input value={form.problemIdentified} onChange={(e) => set('problemIdentified', e.target.value)} />
        </label>
        <label className="field">
          <span>Service required</span>
          <input value={form.serviceRequired} onChange={(e) => set('serviceRequired', e.target.value)} />
        </label>
        <label className="field">
          <span>Budget range</span>
          <input value={form.budgetRange} onChange={(e) => set('budgetRange', e.target.value)} placeholder="e.g. ₹50,000–₹1,00,000" />
        </label>
        <label className="field">
          <span>Expected timeline</span>
          <input value={form.timeline} onChange={(e) => set('timeline', e.target.value)} placeholder="e.g. within a month" />
        </label>
        <label className="field">
          <span>Decision-maker name</span>
          <input value={form.decisionMakerName} onChange={(e) => set('decisionMakerName', e.target.value)} />
        </label>
        <label className="field">
          <span>Last interaction date</span>
          <input type="date" value={form.lastInteractionDate} onChange={(e) => set('lastInteractionDate', e.target.value)} />
        </label>
        <label className="field">
          <span>Next follow-up date</span>
          <input type="date" value={form.nextFollowUpDate} onChange={(e) => set('nextFollowUpDate', e.target.value)} />
        </label>
        <label className="field" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.5rem' }}>
          <input type="checkbox" checked={form.decisionMakerVerified} onChange={(e) => set('decisionMakerVerified', e.target.checked)} />
          <span>Decision-maker verified</span>
        </label>
        <label className="field" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.5rem' }}>
          <input type="checkbox" checked={form.buyingIntentConfirmed} onChange={(e) => set('buyingIntentConfirmed', e.target.checked)} />
          <span>Buying intent confirmed (talked to them)</span>
        </label>
        <label className="field field--wide">
          <span>Qualification notes</span>
          <textarea rows={3} value={form.notes} onChange={(e) => set('notes', e.target.value)} />
        </label>
        <div className="field field--wide">
          <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? 'Saving…' : 'Save qualification'}</button>
        </div>
      </form>
    </div>
  )
}

function LeadFinderLeadDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const { data, error, loading, reload } = useApi(`/leadgen/leads/${id}`)
  const [recalculating, setRecalculating] = useState(false)
  const [auditing, setAuditing] = useState(false)
  const [qualifying, setQualifying] = useState(false)
  const [findingContact, setFindingContact] = useState(false)
  const [contactError, setContactError] = useState('')
  const [actionError, setActionError] = useState('')
  const [draft, setDraft] = useState(null)
  const [draftLoading, setDraftLoading] = useState(false)
  const [draftError, setDraftError] = useState('')

  if (loading && !data) return <p className="leadfinder-note">Loading…</p>
  if (error) return <p className="leadfinder-note leadfinder-note--error">Could not load this lead. {error.message}</p>
  if (!data) return null

  const { lead, audits, tasks } = data

  async function recalc() {
    setRecalculating(true)
    setActionError('')
    try {
      await api(`/leadgen/leads/${id}/score`, { method: 'POST' })
      await reload()
    } catch (err) {
      setActionError(errorText(err))
    } finally {
      setRecalculating(false)
    }
  }

  async function runAudit() {
    setAuditing(true)
    setActionError('')
    try {
      await api(`/leadgen/leads/${id}/audit`, { method: 'POST' })
      await reload()
    } catch (err) {
      setActionError(errorText(err))
    } finally {
      setAuditing(false)
    }
  }

  async function saveQualification(form) {
    setQualifying(true)
    setActionError('')
    try {
      await api(`/leadgen/leads/${id}/qualify`, { method: 'POST', body: form })
      await reload()
    } catch (err) {
      setActionError(errorText(err))
    } finally {
      setQualifying(false)
    }
  }

  async function openOutreachDraft() {
    setDraft({})
    setDraftLoading(true)
    setDraftError('')
    try {
      const result = await api(`/leadgen/leads/${id}/outreach-draft`, { method: 'POST' })
      setDraft(result)
    } catch (err) {
      setDraftError(errorText(err))
    } finally {
      setDraftLoading(false)
    }
  }

  async function findContact() {
    setFindingContact(true)
    setContactError('')
    try {
      await api(`/leadgen/leads/${id}/find-contact`, { method: 'POST' })
      await reload()
    } catch (err) {
      setContactError(errorText(err))
    } finally {
      setFindingContact(false)
    }
  }

  async function deleteLead() {
    if (!(await confirm({ title: 'Delete this lead?', message: 'This cannot be undone.', confirmLabel: 'Delete', tone: 'danger' }))) return
    try {
      await api(`/crm/leadgen-leads/${id}`, { method: 'DELETE' })
      navigate('/leadfinder/leads')
    } catch (err) {
      setActionError(errorText(err))
    }
  }

  return (
    <div className="leadfinder-page">
      <PageHeader title={lead.businessName} subtitle={`${lead.niceName || 'No niche'} · ${lead.city || 'Unknown location'}`}>
        <button type="button" className="btn btn--primary" onClick={openOutreachDraft}>
          <SendIcon /> Generate Personalized Outreach Draft
        </button>
        <button type="button" className="btn btn--ghost" onClick={deleteLead}>Delete</button>
      </PageHeader>

      {actionError && <p className="field__error">{actionError}</p>}
      {lead.isDemoData && <p className="leadfinder-note leadfinder-note--warning">This record is demo data, not a real discovered or imported lead.</p>}

      <div className="leadfinder-detail-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="leadfinder-card">
            <h3>Business information</h3>
            <div className="leadfinder-kv">
              <span className="kv-label"><GlobeIcon /> Website</span>
              <p>{lead.website ? <a href={lead.website} target="_blank" rel="noreferrer">{lead.website}</a> : 'No website found in the available source'}</p>
              <span className="kv-label"><PhoneIcon /> Phone</span><p>{lead.phone || '—'}</p>
              <span className="kv-label"><MailIcon /> Email</span><p>{lead.email || '—'}</p>
              <span className="kv-label"><MapPinIcon /> Address</span><p>{lead.address || [lead.city, lead.state, lead.country].filter(Boolean).join(', ') || '—'}</p>
              <span className="kv-label">Source</span><p>{lead.sourceProvider === 'google_places' ? 'Google Places' : lead.sourceProvider === 'csv_import' ? 'CSV import' : lead.sourceProvider || '—'}</p>
              {lead.sourceUrl && <><span className="kv-label">Reference</span><p><a href={lead.sourceUrl} target="_blank" rel="noreferrer">View source listing</a></p></>}
              <span className="kv-label">Target service</span><p>{lead.service || lead.serviceRequired || '—'}</p>
            </div>
          </div>

          <div className="leadfinder-card">
            <div className="leadfinder-job__head">
              <h3>Decision-maker contact</h3>
              <button type="button" className="btn btn--secondary btn--sm" disabled={findingContact || !lead.website} onClick={findContact}>
                {findingContact ? 'Searching…' : 'Find decision-maker contact'}
              </button>
            </div>
            {!lead.website && <p className="leadfinder-note">No website found in the available source, so there's no domain to search.</p>}
            {contactError && <p className="field__error">{contactError}</p>}
            {lead.foundContactName || lead.foundContactEmail ? (
              <div className="leadfinder-kv">
                <span className="kv-label">Name</span><p>{lead.foundContactName || '—'}</p>
                <span className="kv-label">Email</span><p>{lead.foundContactEmail || '—'}</p>
                <span className="kv-label">Position</span><p>{lead.foundContactPosition || '—'}</p>
                <span className="kv-label">Confidence</span><p>{lead.foundContactConfidence != null ? `${lead.foundContactConfidence}%` : '—'}</p>
              </div>
            ) : (
              <p className="leadfinder-note">No publicly listed contact found yet for this domain. This is unverified data from Hunter.io - confirm it directly before treating anyone as a verified decision-maker.</p>
            )}
          </div>

          <ScoreBreakdown lead={lead} onRecalc={recalc} recalculating={recalculating} />
          <AuditPanel audits={audits} lead={lead} onAudit={runAudit} auditing={auditing} />
          <QualifyForm lead={lead} onSave={saveQualification} saving={qualifying} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="leadfinder-card">
            <h3>Status</h3>
            <Badge tone={CATEGORY_TONE[lead.scoreCategory] || 'neutral'}>{lead.status || 'New'}</Badge>
            <p className="leadfinder-note">Last researched {fmtDateTime(lead.lastResearchedAt)}</p>
          </div>
          {lead.notes && (
            <div className="leadfinder-card">
              <h3>Notes</h3>
              <p>{lead.notes}</p>
            </div>
          )}
          <div className="leadfinder-card">
            <h3>Follow-up tasks</h3>
            {tasks?.length ? tasks.map((t) => (
              <div key={t.id} className="leadfinder-settings-niche">
                <strong>{t.title}</strong>
                <span className="leadfinder-note">Due {t.dueDate}</span>
              </div>
            )) : <p className="leadfinder-note">No follow-up tasks yet. Add one from the generic CRM API (crm/leadgen-tasks).</p>}
          </div>
        </div>
      </div>

      <Modal open={!!draft} onClose={() => setDraft(null)} title="Personalized Outreach Draft" footer={
        draft?.draft && (
          <button type="button" className="btn btn--primary" onClick={() => { navigator.clipboard?.writeText(draft.draft); }}>
            Copy to clipboard
          </button>
        )
      }>
        {draftLoading && <p className="leadfinder-note">Generating…</p>}
        {draftError && <p className="field__error">{draftError}</p>}
        {draft?.draft && (
          <>
            <div className="leadfinder-outreach-draft">{draft.draft}</div>
            <p className="leadfinder-note">{draft.note}</p>
          </>
        )}
      </Modal>
    </div>
  )
}

export default LeadFinderLeadDetail
