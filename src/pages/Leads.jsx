import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/common/PageHeader.jsx'
import Badge from '../components/common/Badge.jsx'
import Drawer from '../components/common/Drawer.jsx'
import KpiCard from '../components/dashboard/KpiCard.jsx'
import TableFooter from '../components/common/TableFooter.jsx'
import { statusTone } from '../components/common/statusTone.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { useLeads } from '../context/LeadsContext.jsx'
import {
  SearchIcon,
  FilterIcon,
  PlusIcon,
  SortIcon,
  CaretUpIcon,
  CaretDownIcon,
  LeadsIcon,
  ContactsIcon,
  FollowupsIcon,
  SalesIcon,
  CalendarIcon,
} from '../components/icons/Icons.jsx'
import '../components/common/PageHeader.css'
import '../components/common/Button.css'
import '../components/common/DataTable.css'
import '../components/common/Form.css'
import './Leads.css'
import { useStoredState } from '../hooks/useStoredState.js'

const statuses = ['New', 'Contacted', 'Qualified', 'Meeting', 'Proposal', 'Negotiation', 'Won', 'Lost']
const sources = ['LinkedIn', 'Cold Email', 'Referral', 'Website', 'WhatsApp', 'Other']
const priorities = ['Low', 'Medium', 'High', 'Urgent']
const priorityRank = { Low: 0, Medium: 1, High: 2, Urgent: 3 }
const statusRank = Object.fromEntries(statuses.map((s, i) => [s, i]))
const PAGE_SIZE = 6

const emptyFilters = { status: '', source: '', industry: '', city: '', employee: '', priority: '', date: '', from: '', to: '' }

const columns = [
  { key: 'company', label: 'Company', sortable: true },
  { key: 'contactName', label: 'Contact', sortable: true },
  { key: 'priority', label: 'Priority', sortable: true },
  { key: 'status', label: 'Status', sortable: true },
  { key: 'assignedTo', label: 'Assigned', sortable: false },
  { key: 'createdAt', label: 'Created', sortable: true },
  { key: 'action', label: 'Action', sortable: false },
]

const DATE_PRESETS = [
  { value: '', label: 'Any time' },
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: 'month', label: 'This month' },
  { value: 'custom', label: 'Custom range…' },
]

function localISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** createdAt is stored as "YYYY-MM-DD"; compare as date strings so time zones can't shift a day. */
function withinDateFilter(lead, { date, from, to }) {
  const created = (lead.createdAt || '').slice(0, 10)
  if (!date && !from && !to) return true
  if (!created) return false
  const today = new Date()
  const daysAgo = (n) => {
    const d = new Date(today)
    d.setDate(d.getDate() - n)
    return localISO(d)
  }
  if (date === 'today' && created !== localISO(today)) return false
  if (date === 'yesterday' && created !== daysAgo(1)) return false
  if (date === '7' && created < daysAgo(6)) return false
  if (date === '30' && created < daysAgo(29)) return false
  if (date === 'month' && created.slice(0, 7) !== localISO(today).slice(0, 7)) return false
  if (from && created < from) return false
  if (to && created > to) return false
  return true
}

function formatCreated(value) {
  if (!value) return '—'
  const [y, m, d] = value.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function compareBy(key) {
  return (a, b) => {
    if (key === 'priority') return priorityRank[a.priority] - priorityRank[b.priority]
    if (key === 'status') return statusRank[a.status] - statusRank[b.status]
    if (key === 'createdAt') return String(a.createdAt || '').localeCompare(String(b.createdAt || ''))
    return String(a[key]).localeCompare(String(b[key]))
  }
}

function Leads() {
  const { user } = useAuth()
  const isManager = user?.role === 'sales-manager'
  const { leads: rows, employees, updateLead, removeLeads } = useLeads()
  const employeeName = (id) => employees.find((e) => e.id === id)?.name ?? id
  // Search, filters, sort and page are remembered per user until cleared by hand, so opening a
  // lead and coming back (or reloading) keeps the list exactly as it was.
  const store = user?.employeeId ? `codlix-leads-view:${user.employeeId}` : null
  const [search, setSearch] = useStoredState(store && `${store}:search`, '')
  const [filters, setFilters] = useStoredState(store && `${store}:filters`, emptyFilters)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [sort, setSort] = useStoredState(store && `${store}:sort`, { key: null, dir: 'asc' })
  const [storedPage, setPage] = useStoredState(store && `${store}:page`, 1)
  const [selected, setSelected] = useState(() => new Set())

  // A custom range counts once, however many of its From/To ends are set.
  const activeFilterCount =
    Object.entries(filters).filter(([k, v]) => v && k !== 'from' && k !== 'to' && !(k === 'date' && v === 'custom')).length +
    (filters.from || filters.to ? 1 : 0)

  const cities = useMemo(
    () => Array.from(new Set(rows.map((l) => (l.city || '').trim()).filter(Boolean))).sort(),
    [rows]
  )

  const industries = useMemo(
    () => Array.from(new Set(rows.map((l) => l.industry).filter(Boolean))).sort(),
    [rows]
  )

  const stats = useMemo(
    () => ({
      total: rows.length,
      new: rows.filter((l) => l.status === 'New').length,
      qualified: rows.filter((l) => l.status === 'Qualified').length,
      won: rows.filter((l) => l.status === 'Won').length,
    }),
    [rows]
  )

  const filteredLeads = useMemo(() => {
    let list = rows.filter((lead) => {
      const q = search.trim().toLowerCase()
      const matchesSearch =
        !q ||
        lead.company.toLowerCase().includes(q) ||
        (lead.contactName ?? '').toLowerCase().includes(q) ||
        (lead.email ?? '').toLowerCase().includes(q)

      const visibleToUser =
        user?.role !== 'sales-executive' ||
        lead.createdBy === user.employeeId ||
        lead.assignedTo === user.employeeId

      return (
        visibleToUser &&
        matchesSearch &&
        (!filters.status || lead.status === filters.status) &&
        (!filters.source || lead.source === filters.source) &&
        (!filters.industry || lead.industry === filters.industry) &&
        (!filters.city || (lead.city || '').trim() === filters.city) &&
        (!filters.employee || lead.assignedTo === filters.employee) &&
        (!filters.priority || lead.priority === filters.priority) &&
        withinDateFilter(lead, filters)
      )
    })

    if (sort.key) {
      list = [...list].sort(compareBy(sort.key))
      if (sort.dir === 'desc') list.reverse()
    }

    return list
  }, [rows, search, filters, sort, user])

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE))
  // The list may have shrunk since the page was remembered.
  const page = Math.min(Math.max(1, Number(storedPage) || 1), totalPages)
  const pageRows = filteredLeads.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const pageIds = pageRows.map((l) => l.id)
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id))

  function updateFilter(key, value) {
    setFilters((prev) => {
      const next = { ...prev, [key]: value }
      // Typing a From/To date switches the preset to a custom range so the two never disagree.
      if ((key === 'from' || key === 'to') && value) next.date = 'custom'
      return next
    })
    setPage(1)
  }

  function changeDatePreset(value) {
    setFilters((prev) => ({ ...prev, date: value, ...(value === 'custom' ? {} : { from: '', to: '' }) }))
    setPage(1)
  }

  function clearAll() {
    setFilters(emptyFilters)
    setSearch('')
    setPage(1)
  }

  function changeSearch(value) {
    setSearch(value)
    setPage(1)
  }

  function toggleSort(key) {
    setSort((prev) => {
      if (prev.key !== key) return { key, dir: 'asc' }
      return { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
    })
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
      if (allPageSelected) pageIds.forEach((id) => next.delete(id))
      else pageIds.forEach((id) => next.add(id))
      return next
    })
  }

  function goToPage(next) {
    setPage(Math.min(Math.max(1, next), totalPages))
  }

  function deleteSelected() {
    removeLeads([...selected])
    setSelected(new Set())
  }

  function reassignLead(id, assignedTo) {
    updateLead(id, { assignedTo })
  }

  return (
    <div className="leads-page">
      <PageHeader title="Leads" subtitle="Manage and track every lead across your pipeline">
        <Link to="/leads/new" className="btn btn--primary">
          <PlusIcon /> Add Lead
        </Link>
      </PageHeader>

      <div className="leads-stats">
        <KpiCard label="Total Leads" value={stats.total} icon={LeadsIcon} accent="#2a78d6" />
        <KpiCard label="New" value={stats.new} icon={ContactsIcon} accent="#eb6834" />
        <KpiCard label="Qualified" value={stats.qualified} icon={FollowupsIcon} accent="#1baf7a" />
        <KpiCard label="Won" value={stats.won} icon={SalesIcon} accent="#eda100" />
      </div>

      <div className="data-table-wrap">
        <div className="data-table-wrap__toolbar">
          <div className="data-table-wrap__toolbar-title">
            <h3>All Leads</h3>
            <span>{filteredLeads.length} of {rows.length}</span>
          </div>
          <div className="leads-search">
            <SearchIcon className="leads-search__icon" />
            <input
              type="text"
              placeholder="Search by company, contact or email..."
              value={search}
              onChange={(e) => changeSearch(e.target.value)}
            />
          </div>
          <div className={`leads-date${filters.date || filters.from || filters.to ? ' is-active' : ''}`}>
            <CalendarIcon className="leads-search__icon" />
            <select aria-label="Created date" value={filters.date} onChange={(e) => changeDatePreset(e.target.value)}>
              {DATE_PRESETS.map((o) => (
                <option key={o.value} value={o.value}>{o.value ? o.label : 'Created: any time'}</option>
              ))}
            </select>
            {filters.date === 'custom' && (
              <>
                <input type="date" aria-label="Created from" value={filters.from} max={filters.to || undefined} onChange={(e) => updateFilter('from', e.target.value)} />
                <span className="leads-date__sep">to</span>
                <input type="date" aria-label="Created to" value={filters.to} min={filters.from || undefined} onChange={(e) => updateFilter('to', e.target.value)} />
              </>
            )}
          </div>
          <button className="btn btn--secondary" onClick={() => setDrawerOpen(true)}>
            <FilterIcon /> Filter
            {activeFilterCount > 0 && <span className="leads-filter-count">{activeFilterCount}</span>}
          </button>
          {(activeFilterCount > 0 || search) && (
            <button type="button" className="btn btn--ghost" onClick={clearAll}>
              Clear
            </button>
          )}
        </div>

        {isManager && selected.size > 0 && (
          <div className="data-table__bulk-bar">
            <span>{selected.size} selected</span>
            <div className="data-table__bulk-bar-actions">
              <button className="btn btn--sm btn--ghost" onClick={() => setSelected(new Set())}>
                Clear
              </button>
              <button className="btn btn--sm btn--dark" onClick={deleteSelected}>
                Delete
              </button>
            </div>
          </div>
        )}

        <div className="data-table-wrap__scroll">
          <table className="data-table">
            <thead>
              <tr>
                {isManager && (
                  <th className="data-table__checkbox-col">
                    <input
                      type="checkbox"
                      checked={allPageSelected}
                      onChange={toggleAllOnPage}
                      aria-label="Select all rows on this page"
                    />
                  </th>
                )}
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`${col.sortable ? 'is-sortable' : ''}${sort.key === col.key ? ' is-sorted' : ''}`}
                    onClick={() => col.sortable && toggleSort(col.key)}
                  >
                    <span className="data-table__th-inner">
                      {col.label}
                      {col.sortable && (
                        sort.key === col.key
                          ? (sort.dir === 'asc' ? <CaretUpIcon className="data-table__sort-icon" /> : <CaretDownIcon className="data-table__sort-icon" />)
                          : <SortIcon className="data-table__sort-icon" />
                      )}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageRows.map((lead) => (
                <tr key={lead.id} className={selected.has(lead.id) ? 'is-selected' : ''}>
                  {isManager && (
                    <td>
                      <input
                        type="checkbox"
                        checked={selected.has(lead.id)}
                        onChange={() => toggleRow(lead.id)}
                        aria-label={`Select ${lead.company}`}
                      />
                    </td>
                  )}
                  <td className="leads-company-cell">
                    <p className="data-table__primary">{lead.company}</p>
                    <p className="data-table__secondary">{lead.industry}</p>
                  </td>
                  <td>
                    <p className="data-table__primary">{lead.contactName}</p>
                    <p className="data-table__secondary">{lead.designation}</p>
                  </td>
                  <td>
                    <p className="data-table__primary">{lead.priority}</p>
                  </td>
                  <td>
                    <Badge tone={statusTone(lead.status)}>{lead.status}</Badge>
                  </td>
                  <td>
                    {user?.role === 'sales-manager' ? (
                      <select
                        className="leads-assign-select"
                        value={lead.assignedTo || ''}
                        onChange={(e) => reassignLead(lead.id, e.target.value)}
                      >
                        <option value="">Unassigned</option>
                        {employees.map((emp) => (
                          <option key={emp.id} value={emp.id}>
                            {emp.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="data-table__muted">{employeeName(lead.assignedTo)}</span>
                    )}
                  </td>
                  <td className="data-table__muted leads-created-cell">{formatCreated(lead.createdAt)}</td>
                  <td>
                    <div className="data-table__actions">
                      <Link to={`/leads/${lead.id}`} className="data-table__link">
                        View
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredLeads.length === 0 && (
            <div className="data-table__empty">No leads match your search or filters.</div>
          )}
        </div>

        {filteredLeads.length > 0 && (
          <TableFooter page={page} pageSize={PAGE_SIZE} total={filteredLeads.length} onPageChange={goToPage} />
        )}
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Filter Leads"
        footer={
          <>
            <button className="btn btn--ghost btn--block" onClick={() => { setFilters(emptyFilters); setPage(1) }}>
              Clear all
            </button>
            <button className="btn btn--primary btn--block" onClick={() => setDrawerOpen(false)}>
              Show {filteredLeads.length} results
            </button>
          </>
        }
      >
        <div className="field">
          <label>Status</label>
          <select value={filters.status} onChange={(e) => updateFilter('status', e.target.value)}>
            <option value="">Any status</option>
            {statuses.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Source</label>
          <select value={filters.source} onChange={(e) => updateFilter('source', e.target.value)}>
            <option value="">Any source</option>
            {sources.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Industry</label>
          <select value={filters.industry} onChange={(e) => updateFilter('industry', e.target.value)}>
            <option value="">Any industry</option>
            {industries.map((i) => (
              <option key={i} value={i}>{i}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>City</label>
          <select value={filters.city} onChange={(e) => updateFilter('city', e.target.value)}>
            <option value="">Any city</option>
            {cities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Employee</label>
          <select value={filters.employee} onChange={(e) => updateFilter('employee', e.target.value)}>
            <option value="">Any employee</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Priority</label>
          <select value={filters.priority} onChange={(e) => updateFilter('priority', e.target.value)}>
            <option value="">Any priority</option>
            {priorities.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Date created</label>
          <select value={filters.date} onChange={(e) => changeDatePreset(e.target.value)}>
            {DATE_PRESETS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        <div className="form-grid">
          <div className="field">
            <label>Created from</label>
            <input type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => updateFilter('from', e.target.value)} />
          </div>
          <div className="field">
            <label>Created to</label>
            <input type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => updateFilter('to', e.target.value)} />
          </div>
        </div>
      </Drawer>
    </div>
  )
}

export default Leads
