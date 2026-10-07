import { useMemo, useState } from 'react'
import Badge from '../components/common/Badge.jsx'
import Modal from '../components/common/Modal.jsx'
import PageHeader from '../components/common/PageHeader.jsx'
import { useApi } from '../hooks/useApi.js'
import { useLeads } from '../context/LeadsContext.jsx'
import { useConfirm } from '../components/common/ConfirmProvider.jsx'
import { api, ApiError } from '../api/client.js'
import { GlobeIcon, MailIcon, PhoneIcon, SearchIcon, FolderIcon, CalendarIcon } from '../components/icons/Icons.jsx'
import '../components/common/PageHeader.css'
import '../components/common/Button.css'
import '../components/common/DataTable.css'
import './WebsiteLeads.css'

const TYPE_LABELS = { quote: 'Get a Quote', contact: 'Contact Us', audit: 'Free Audit' }
const TYPE_TONE = { quote: 'medium', contact: 'soft', audit: 'strong' }
const TABS = [
  { value: '', label: 'All' },
  { value: 'quote', label: 'Get a Quote' },
  { value: 'contact', label: 'Contact Us' },
  { value: 'audit', label: 'Free Audit' },
]

function personName(s) {
  return s.type === 'contact' ? `${s.firstName} ${s.lastName}`.trim() : s.name || '—'
}

function summaryText(s) {
  return s.type === 'quote' ? s.requirement : s.message || (s.type === 'audit' ? s.website : '')
}

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
}

function WebsiteLeads() {
  const { data, error, loading, reload } = useApi('/website/submissions')
  const { leads, addLead } = useLeads()
  const confirm = useConfirm()
  const [tab, setTab] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [converting, setConverting] = useState('')
  const [deletingId, setDeletingId] = useState('')
  const [actionError, setActionError] = useState('')

  const submissions = useMemo(() => data ?? [], [data])
  const existingPhones = useMemo(() => new Set(leads.map((l) => l.phone).filter(Boolean)), [leads])

  const counts = useMemo(
    () => ({
      total: submissions.length,
      quote: submissions.filter((s) => s.type === 'quote').length,
      contact: submissions.filter((s) => s.type === 'contact').length,
      audit: submissions.filter((s) => s.type === 'audit').length,
    }),
    [submissions]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return submissions.filter((s) => {
      if (tab && s.type !== tab) return false
      if (!q) return true
      return [personName(s), s.phone, s.email, s.business, s.website, summaryText(s)]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q))
    })
  }, [submissions, tab, search])

  async function addAsLead(s) {
    setConverting(s.id)
    setActionError('')
    try {
      await addLead({
        company: s.business?.trim() || s.website?.trim() || personName(s) || 'Website Enquiry',
        contactName: personName(s),
        phone: s.phone || '',
        email: s.email || '',
        website: s.website || '',
        source: 'Website',
        notes: [TYPE_LABELS[s.type], summaryText(s), s.areas?.length ? `Audit areas: ${s.areas.join(', ')}` : '']
          .filter(Boolean)
          .join('\n'),
      })
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Could not create the lead.')
    } finally {
      setConverting('')
    }
  }

  async function deleteSubmission(s) {
    if (!(await confirm({
      title: 'Delete this submission?',
      message: `${personName(s)}'s ${TYPE_LABELS[s.type].toLowerCase()} submission will be removed. This cannot be undone.`,
      confirmLabel: 'Delete',
      tone: 'danger',
    }))) return
    setDeletingId(s.id)
    setActionError('')
    try {
      await api(`/website/submissions/${encodeURIComponent(s.id)}`, { method: 'DELETE' })
      if (selected?.id === s.id) setSelected(null)
      await reload()
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Could not delete the submission.')
    } finally {
      setDeletingId('')
    }
  }

  return (
    <div className="website-leads-page">
      <PageHeader title="Website Enquiries" subtitle="Get a Quote, Contact Us and Free Audit submissions from codlixtech.in" />

      <div className="website-leads-stats">
        <div className="website-leads-stat">
          <span className="website-leads-stat__icon"><FolderIcon /></span>
          <div><p className="website-leads-stat__value">{counts.total}</p><p className="website-leads-stat__label">Total</p></div>
        </div>
        <div className="website-leads-stat">
          <span className="website-leads-stat__icon"><FolderIcon /></span>
          <div><p className="website-leads-stat__value">{counts.quote}</p><p className="website-leads-stat__label">Get a Quote</p></div>
        </div>
        <div className="website-leads-stat">
          <span className="website-leads-stat__icon"><MailIcon /></span>
          <div><p className="website-leads-stat__value">{counts.contact}</p><p className="website-leads-stat__label">Contact Us</p></div>
        </div>
        <div className="website-leads-stat">
          <span className="website-leads-stat__icon"><GlobeIcon /></span>
          <div><p className="website-leads-stat__value">{counts.audit}</p><p className="website-leads-stat__label">Free Audit</p></div>
        </div>
      </div>

      <div className="data-table-wrap">
        <div className="data-table-wrap__toolbar">
          <div className="data-table-wrap__toolbar-title">
            <h3>{TABS.find((t) => t.value === tab)?.label}</h3>
            <span>{filtered.length} of {submissions.length}</span>
          </div>
          <div className="website-leads-search">
            <SearchIcon className="website-leads-search__icon" />
            <input
              type="text"
              placeholder="Search by name, phone, email or message..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="website-leads-tabs">
          {TABS.map((t) => (
            <button key={t.value} type="button" className={`website-leads-tab${tab === t.value ? ' is-active' : ''}`} onClick={() => setTab(t.value)}>
              {t.label}
            </button>
          ))}
        </div>

        {actionError && <p className="field__error website-leads-error">{actionError}</p>}

        <div className="data-table-wrap__scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Name</th>
                <th>Contact</th>
                <th>Details</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const alreadyLead = s.phone && existingPhones.has(s.phone)
                return (
                  <tr key={s.id} className="is-clickable" onClick={() => setSelected(s)}>
                    <td><Badge tone={TYPE_TONE[s.type]}>{TYPE_LABELS[s.type]}</Badge></td>
                    <td className="data-table__primary">{personName(s)}</td>
                    <td>
                      <p className="data-table__muted">{s.phone}</p>
                      {s.email && <p className="data-table__secondary">{s.email}</p>}
                    </td>
                    <td className="data-table__secondary website-leads-summary">{summaryText(s)}</td>
                    <td className="data-table__muted">{formatDate(s.createdAt)}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="website-leads-row-actions">
                        {alreadyLead ? (
                          <span className="data-table__muted">Already a lead</span>
                        ) : (
                          <button type="button" className="data-table__link" disabled={converting === s.id} onClick={() => addAsLead(s)}>
                            {converting === s.id ? 'Adding…' : 'Add as Lead'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="data-table__link website-leads-row-actions__delete"
                          disabled={deletingId === s.id}
                          onClick={() => deleteSubmission(s)}
                        >
                          {deletingId === s.id ? 'Deleting…' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!loading && filtered.length === 0 && (
            <div className="data-table__empty">{error ? `Could not load submissions. ${error.message}` : 'No submissions match.'}</div>
          )}
        </div>
      </div>

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? TYPE_LABELS[selected.type] : ''}
        footer={
          selected && (
            <button type="button" className="btn btn--ghost website-leads-row-actions__delete" disabled={deletingId === selected.id} onClick={() => deleteSubmission(selected)}>
              {deletingId === selected.id ? 'Deleting…' : 'Delete submission'}
            </button>
          )
        }
      >
        {selected && (
          <div className="website-leads-detail">
            <div className="website-leads-detail__row"><span className="kv-label">Name</span><p>{personName(selected)}</p></div>
            {selected.phone && <div className="website-leads-detail__row"><span className="kv-label"><PhoneIcon /> Phone</span><p>{selected.phone}</p></div>}
            {selected.email && <div className="website-leads-detail__row"><span className="kv-label"><MailIcon /> Email</span><p>{selected.email}</p></div>}
            {selected.website && <div className="website-leads-detail__row"><span className="kv-label"><GlobeIcon /> Website</span><p>{selected.website}</p></div>}
            {selected.business && <div className="website-leads-detail__row"><span className="kv-label">Business</span><p>{selected.business}</p></div>}
            {selected.areas?.length > 0 && (
              <div className="website-leads-detail__row">
                <span className="kv-label">Audit areas</span>
                <div className="website-leads-detail__chips">{selected.areas.map((a) => <Badge key={a} tone="outline">{a}</Badge>)}</div>
              </div>
            )}
            {summaryText(selected) && (
              <div className="website-leads-detail__row">
                <span className="kv-label">{selected.type === 'quote' ? 'Requirement' : 'Message'}</span>
                <p className="website-leads-detail__message">{summaryText(selected)}</p>
              </div>
            )}
            <div className="website-leads-detail__row"><span className="kv-label"><CalendarIcon /> Submitted</span><p>{formatDate(selected.createdAt)}</p></div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default WebsiteLeads
