import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader.jsx'
import Badge from '../../components/common/Badge.jsx'
import Drawer from '../../components/common/Drawer.jsx'
import TableFooter from '../../components/common/TableFooter.jsx'
import { useApi } from '../../hooks/useApi.js'
import { useConfirm } from '../../components/common/ConfirmProvider.jsx'
import { api, apiDownload, ApiError } from '../../api/client.js'
import { ScorePill, CATEGORY_TONE, fmtDate } from './leadfinderHelpers.jsx'
import { SearchIcon, FilterIcon, DownloadIcon } from '../../components/icons/Icons.jsx'
import '../../components/common/PageHeader.css'
import '../../components/common/Button.css'
import '../../components/common/DataTable.css'
import '../../components/common/Form.css'
import './leadfinder.css'

const PAGE_SIZE = 20
const STATUSES = ['New', 'Researched', 'Contacted', 'Replied', 'Qualified', 'Meeting Scheduled', 'Proposal Sent', 'Negotiation', 'Won', 'Lost', 'Nurture']
const emptyFilters = { niche: '', status: '', minScore: '' }

function statusToneFor(s) {
  return { new: 'neutral', contacted: 'soft', qualified: 'medium', won: 'dark', lost: 'outline' }[s?.toLowerCase()] || 'neutral'
}

async function downloadExport(ids) {
  const query = ids?.length ? `?ids=${ids.join(',')}` : ''
  const blob = await apiDownload(`/leadgen/leads/export${query}`)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'leadfinder-leads.csv'
  a.click()
  URL.revokeObjectURL(url)
}

function LeadFinderLeads() {
  const niches = useApi('/crm/leadgen-niches')
  const confirm = useConfirm()
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState(emptyFilters)
  const [sort, setSort] = useState('score_desc')
  const [page, setPage] = useState(1)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selected, setSelected] = useState(() => new Set())
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  const query = useMemo(() => {
    const params = new URLSearchParams({ sort, page: String(page), pageSize: String(PAGE_SIZE) })
    if (search) params.set('search', search)
    if (filters.niche) params.set('niche', filters.niche)
    if (filters.status) params.set('status', filters.status)
    if (filters.minScore) params.set('minScore', filters.minScore)
    return params.toString()
  }, [search, filters, sort, page])

  const { data, error, loading, reload } = useApi(`/leadgen/leads?${query}`)
  const leads = data?.items || []
  const total = data?.total || 0
  const nicheName = (id) => niches.data?.find((n) => n.id === id)?.name || id || '—'

  const activeFilterCount = Object.values(filters).filter(Boolean).length
  const allOnPageSelected = leads.length > 0 && leads.every((l) => selected.has(l.id))

  function updateFilter(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value }))
    setPage(1)
  }

  function toggleRow(id) {
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  function toggleAllOnPage() {
    setSelected((prev) => {
      const next = new Set(prev)
      if (allOnPageSelected) leads.forEach((l) => next.delete(l.id))
      else leads.forEach((l) => next.add(l.id))
      return next
    })
  }

  async function recalculateSelected() {
    setBusy(true)
    setActionError('')
    try {
      await Promise.all([...selected].map((id) => api(`/leadgen/leads/${id}/score`, { method: 'POST' })))
      await reload()
      setSelected(new Set())
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Could not recalculate every selected lead.')
    } finally {
      setBusy(false)
    }
  }

  async function deleteSelected() {
    if (!(await confirm({ title: `Delete ${selected.size} lead(s)?`, message: 'This cannot be undone.', confirmLabel: 'Delete', tone: 'danger' }))) return
    setBusy(true)
    setActionError('')
    try {
      await Promise.all([...selected].map((id) => api(`/crm/leadgen-leads/${id}`, { method: 'DELETE' })))
      await reload()
      setSelected(new Set())
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Could not delete every selected lead.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="leadfinder-page">
      <PageHeader title="All Leads" subtitle="Every discovered or imported business, ranked by qualification score">
        <button type="button" className="btn btn--secondary" onClick={() => downloadExport()}>
          <DownloadIcon /> Export all
        </button>
      </PageHeader>

      <div className="data-table-wrap">
        <div className="data-table-wrap__toolbar">
          <div className="data-table-wrap__toolbar-title">
            <h3>Leads</h3>
            <span>{total} total</span>
          </div>
          <div className="leads-search">
            <SearchIcon className="leads-search__icon" />
            <input type="text" placeholder="Search by name or city…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
          </div>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="score_desc">Score: high to low</option>
            <option value="score_asc">Score: low to high</option>
            <option value="newest">Newest first</option>
          </select>
          <button className="btn btn--secondary" onClick={() => setDrawerOpen(true)}>
            <FilterIcon /> Filter
            {activeFilterCount > 0 && <span className="leads-filter-count">{activeFilterCount}</span>}
          </button>
        </div>

        {selected.size > 0 && (
          <div className="data-table__bulk-bar">
            <span>{selected.size} selected</span>
            <div className="data-table__bulk-bar-actions">
              <button className="btn btn--sm btn--ghost" onClick={() => setSelected(new Set())}>Clear</button>
              <button className="btn btn--sm btn--secondary" disabled={busy} onClick={recalculateSelected}>Recalculate score</button>
              <button className="btn btn--sm btn--secondary" disabled={busy} onClick={() => downloadExport([...selected])}>Export selected</button>
              <button className="btn btn--sm btn--dark" disabled={busy} onClick={deleteSelected}>Delete</button>
            </div>
          </div>
        )}
        {actionError && <p className="field__error">{actionError}</p>}

        <div className="data-table-wrap__scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th className="data-table__checkbox-col">
                  <input type="checkbox" checked={allOnPageSelected} onChange={toggleAllOnPage} aria-label="Select all rows on this page" />
                </th>
                <th>Business</th>
                <th>Niche</th>
                <th>City</th>
                <th>Website</th>
                <th>Contact</th>
                <th>Score</th>
                <th>Status</th>
                <th>Researched</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => (
                <tr key={lead.id} className={selected.has(lead.id) ? 'is-selected' : ''}>
                  <td>
                    <input type="checkbox" checked={selected.has(lead.id)} onChange={() => toggleRow(lead.id)} aria-label={`Select ${lead.businessName}`} />
                  </td>
                  <td>
                    <p className="data-table__primary">{lead.businessName}</p>
                    {lead.isDemoData && <Badge tone="outline">Demo data</Badge>}
                  </td>
                  <td className="data-table__secondary">{nicheName(lead.niche)}</td>
                  <td className="data-table__secondary">{lead.city || '—'}</td>
                  <td className="data-table__secondary">
                    {lead.website ? <a href={lead.website} target="_blank" rel="noreferrer">{lead.website.replace(/^https?:\/\//, '')}</a> : 'No website found'}
                  </td>
                  <td className="data-table__secondary">{lead.phone || lead.email || '—'}</td>
                  <td><ScorePill score={lead.qualificationScore} /></td>
                  <td><Badge tone={lead.scoreCategory ? CATEGORY_TONE[lead.scoreCategory] : statusToneFor(lead.status)}>{lead.status || 'New'}</Badge></td>
                  <td className="data-table__muted">{fmtDate(lead.lastResearchedAt)}</td>
                  <td>
                    <Link to={`/leadfinder/leads/${lead.id}`} className="data-table__link">View</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && leads.length === 0 && (
            <div className="data-table__empty">{error ? `Could not load leads. ${error.message}` : 'No leads yet. Run a discovery search or import a CSV.'}</div>
          )}
        </div>

        {total > 0 && <TableFooter page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />}
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Filter Leads"
        footer={
          <>
            <button className="btn btn--ghost btn--block" onClick={() => setFilters(emptyFilters)}>Clear all</button>
            <button className="btn btn--primary btn--block" onClick={() => setDrawerOpen(false)}>Apply</button>
          </>
        }
      >
        <div className="field">
          <label>Niche</label>
          <select value={filters.niche} onChange={(e) => updateFilter('niche', e.target.value)}>
            <option value="">Any niche</option>
            {(niches.data || []).map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Status</label>
          <select value={filters.status} onChange={(e) => updateFilter('status', e.target.value)}>
            <option value="">Any status</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Minimum score</label>
          <input type="number" min={0} max={100} value={filters.minScore} onChange={(e) => updateFilter('minScore', e.target.value)} placeholder="e.g. 70 for High priority only" />
        </div>
      </Drawer>
    </div>
  )
}

export default LeadFinderLeads
