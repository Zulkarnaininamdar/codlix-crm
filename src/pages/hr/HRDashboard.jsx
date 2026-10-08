import { useMemo, useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import Badge from '../../components/common/Badge.jsx'
import Drawer from '../../components/common/Drawer.jsx'
import Tabs from '../../components/common/Tabs.jsx'
import { useLeads } from '../../context/LeadsContext.jsx'
import { useAuth } from '../../auth/AuthContext.jsx'
import { api, ApiError } from '../../api/client.js'
import { statusTone } from '../../components/common/statusTone.js'
import { SearchIcon } from '../../components/icons/Icons.jsx'
import { Section, StatTile, fmtDate } from '../insights/insightsHelpers.jsx'
import HRAttendance from './HRAttendance.jsx'
import HRLeave from './HRLeave.jsx'
import HRPerformance from './HRPerformance.jsx'
import HRDocuments from './HRDocuments.jsx'
import HROnboarding from './HROnboarding.jsx'
import HRAnnouncements from './HRAnnouncements.jsx'
import '../../components/common/PageHeader.css'
import '../../components/common/Button.css'
import '../../components/common/DataTable.css'
import '../../components/common/Form.css'
import '../insights/insights.css'
import './hr.css'

const TABS = [
  { value: 'overview', label: 'Overview' },
  { value: 'directory', label: 'Directory' },
  { value: 'attendance', label: 'Attendance' },
  { value: 'leave', label: 'Leave' },
  { value: 'performance', label: 'Performance' },
  { value: 'documents', label: 'Documents' },
  { value: 'onboarding', label: 'Onboarding' },
  { value: 'announcements', label: 'Announcements' },
]

const DEPARTMENTS = ['Sales', 'Marketing']
const STATUSES = ['Active', 'Inactive', 'On Leave']
const EMPTY_PROFILE = {
  birthday: '', gender: '', location: '', emergencyContactName: '', emergencyContactPhone: '', skills: '', reportingTo: '', status: 'Active',
}

function initials(name = '') {
  return name.split(' ').filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase()
}

function daysUntil(dateStr, today) {
  if (!dateStr) return null
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return null
  const next = new Date(today.getFullYear(), d.getMonth(), d.getDate())
  if (next < today) next.setFullYear(today.getFullYear() + 1)
  return Math.round((next - today) / 86400000)
}

function OverviewTab({ employees }) {
  const today = useMemo(() => new Date(new Date().toDateString()), [])
  const stats = useMemo(() => {
    const byDept = {}
    let active = 0
    let newThisMonth = 0
    employees.forEach((e) => {
      byDept[e.department || 'Other'] = (byDept[e.department || 'Other'] || 0) + 1
      if ((e.status || 'Active') === 'Active') active += 1
      const joined = e.joinDate ? new Date(e.joinDate) : null
      if (joined && joined.getMonth() === today.getMonth() && joined.getFullYear() === today.getFullYear()) newThisMonth += 1
    })
    return { total: employees.length, byDept, active, newThisMonth }
  }, [employees, today])

  const anniversaries = useMemo(
    () => employees
      .map((e) => ({ ...e, in: daysUntil(e.joinDate, today) }))
      .filter((e) => e.in !== null && e.in <= 30)
      .sort((a, b) => a.in - b.in),
    [employees, today]
  )
  const birthdays = useMemo(
    () => employees
      .map((e) => ({ ...e, in: daysUntil(e.birthday, today) }))
      .filter((e) => e.in !== null && e.in <= 30)
      .sort((a, b) => a.in - b.in),
    [employees, today]
  )

  return (
    <>
      <div className="insights-tiles">
        <StatTile label="Total Employees" value={stats.total} />
        <StatTile label="Active" value={stats.active} />
        <StatTile label="Sales" value={stats.byDept.Sales || 0} />
        <StatTile label="Marketing" value={stats.byDept.Marketing || 0} />
        <StatTile label="New This Month" value={stats.newThisMonth} />
      </div>

      <Section title="Upcoming Work Anniversaries" subtitle="Next 30 days">
        {anniversaries.length === 0 ? <p className="insights-note">None in the next 30 days.</p> : (
          <ul className="hr-mini-list">
            {anniversaries.map((e) => (
              <li key={e.id}>
                <span className="data-table__avatar">{initials(e.name)}</span>
                <span className="data-table__primary">{e.name}</span>
                <span className="data-table__secondary">{e.in === 0 ? 'Today' : `in ${e.in} day${e.in === 1 ? '' : 's'}`} · joined {fmtDate(e.joinDate, { year: 'numeric', month: 'short', day: 'numeric' })}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Upcoming Birthdays" subtitle="Next 30 days (set a birthday in Directory to show here)">
        {birthdays.length === 0 ? <p className="insights-note">None recorded in the next 30 days.</p> : (
          <ul className="hr-mini-list">
            {birthdays.map((e) => (
              <li key={e.id}>
                <span className="data-table__avatar">{initials(e.name)}</span>
                <span className="data-table__primary">{e.name}</span>
                <span className="data-table__secondary">{e.in === 0 ? 'Today' : `in ${e.in} day${e.in === 1 ? '' : 's'}`}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  )
}

function DirectoryTab({ employees, isManager, onChanged }) {
  const [search, setSearch] = useState('')
  const [dept, setDept] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_PROFILE)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return employees.filter((e) => {
      if (dept && e.department !== dept) return false
      if (!q) return true
      return [e.name, e.role, e.email, e.phone, e.location].filter(Boolean).some((v) => v.toLowerCase().includes(q))
    })
  }, [employees, search, dept])

  function openEdit(e) {
    setEditing(e)
    setForm({
      birthday: e.birthday || '', gender: e.gender || '', location: e.location || '',
      emergencyContactName: e.emergencyContactName || '', emergencyContactPhone: e.emergencyContactPhone || '',
      skills: e.skills || '', reportingTo: e.reportingTo || '', status: e.status || 'Active',
    })
    setError('')
  }

  async function save(ev) {
    ev.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api(`/employees/${encodeURIComponent(editing.id)}`, { method: 'PATCH', body: form })
      setEditing(null)
      onChanged()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="data-table-wrap">
        <div className="data-table-wrap__toolbar">
          <div className="data-table-wrap__toolbar-title">
            <h3>Directory</h3>
            <span>{filtered.length} of {employees.length}</span>
          </div>
          <div className="hr-search">
            <SearchIcon className="hr-search__icon" />
            <input type="text" placeholder="Search by name, role, email..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="hr-select" value={dept} onChange={(e) => setDept(e.target.value)}>
            <option value="">All departments</option>
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div className="data-table-wrap__scroll">
          <table className="data-table">
            <thead><tr><th>Employee</th><th>Department</th><th>Role</th><th>Contact</th><th>Location</th><th>Status</th><th>Joined</th>{isManager && <th>Action</th>}</tr></thead>
            <tbody>
              {filtered.map((e) => (
                <tr key={e.id}>
                  <td>
                    <div className="data-table__who">
                      <span className="data-table__avatar">{initials(e.name)}</span>
                      <p className="data-table__primary">{e.name}</p>
                    </div>
                  </td>
                  <td className="data-table__muted">{e.department}</td>
                  <td className="data-table__muted">{e.role}</td>
                  <td>
                    <p className="data-table__secondary">{e.email}</p>
                    <p className="data-table__secondary">{e.phone}</p>
                  </td>
                  <td className="data-table__muted">{e.location}</td>
                  <td><Badge tone={statusTone(e.status)}>{e.status || 'Active'}</Badge></td>
                  <td className="data-table__muted">{fmtDate(e.joinDate, { year: 'numeric', month: 'short', day: 'numeric' })}</td>
                  {isManager && (
                    <td><button type="button" className="data-table__link" onClick={() => openEdit(e)}>Edit</button></td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <div className="data-table__empty">No employees match.</div>}
        </div>
      </div>

      <Drawer
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing ? `Edit ${editing.name}` : 'Edit profile'}
        footer={
          <>
            <button className="btn btn--ghost btn--block" onClick={() => setEditing(null)} disabled={saving}>Cancel</button>
            <button type="submit" form="hr-profile-form" className="btn btn--primary btn--block" disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</button>
          </>
        }
      >
        <form id="hr-profile-form" onSubmit={save} noValidate>
          <div className="field">
            <label>Status</label>
            <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Birthday</label>
            <input type="date" value={form.birthday} onChange={(e) => setForm((p) => ({ ...p, birthday: e.target.value }))} />
          </div>
          <div className="field">
            <label>Gender</label>
            <input value={form.gender} onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value }))} />
          </div>
          <div className="field">
            <label>Location</label>
            <input value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} />
          </div>
          <div className="field">
            <label>Reports To</label>
            <input value={form.reportingTo} onChange={(e) => setForm((p) => ({ ...p, reportingTo: e.target.value }))} placeholder="Manager's name" />
          </div>
          <div className="field">
            <label>Skills</label>
            <input value={form.skills} onChange={(e) => setForm((p) => ({ ...p, skills: e.target.value }))} placeholder="Comma-separated" />
          </div>
          <div className="field">
            <label>Emergency Contact Name</label>
            <input value={form.emergencyContactName} onChange={(e) => setForm((p) => ({ ...p, emergencyContactName: e.target.value }))} />
          </div>
          <div className="field">
            <label>Emergency Contact Phone</label>
            <input value={form.emergencyContactPhone} onChange={(e) => setForm((p) => ({ ...p, emergencyContactPhone: e.target.value }))} />
          </div>
          {error && <p className="field__error">{error}</p>}
        </form>
      </Drawer>
    </>
  )
}

function HRDashboard() {
  const { employees, refresh } = useLeads()
  const { user } = useAuth()
  // HR's own login is the primary admin here; a sales manager keeps backend access as a fallback.
  const isManager = user?.role === 'hr-manager' || user?.role === 'sales-manager'
  const [tab, setTab] = useState('overview')

  return (
    <div className="insights-page">
      <PageHeader title="HR" subtitle="Employees, attendance, leave and more" />
      <Tabs tabs={TABS} active={tab} onChange={setTab} />
      {tab === 'overview' && <OverviewTab employees={employees} />}
      {tab === 'directory' && <DirectoryTab employees={employees} isManager={isManager} onChanged={refresh} />}
      {tab === 'attendance' && <HRAttendance employees={employees} isManager={isManager} />}
      {tab === 'leave' && <HRLeave employees={employees} isManager={isManager} />}
      {tab === 'performance' && <HRPerformance employees={employees} isManager={isManager} />}
      {tab === 'documents' && <HRDocuments employees={employees} isManager={isManager} />}
      {tab === 'onboarding' && <HROnboarding employees={employees} isManager={isManager} />}
      {tab === 'announcements' && <HRAnnouncements isManager={isManager} />}
    </div>
  )
}

export default HRDashboard
