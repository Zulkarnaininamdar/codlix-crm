import { useMemo, useState } from 'react'
import PageHeader from '../components/common/PageHeader.jsx'
import Drawer from '../components/common/Drawer.jsx'
import { useCrm } from '../hooks/useCrm.js'
import { useLeads } from '../context/LeadsContext.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { PlusIcon } from '../components/icons/Icons.jsx'
import { Section, StatTile, fmtDate, fmtNum } from './insights/insightsHelpers.jsx'
import '../components/common/PageHeader.css'
import '../components/common/Button.css'
import '../components/common/DataTable.css'
import '../components/common/Form.css'
import './insights/insights.css'
import './hr/hr.css'

const FIELDS = [
  { key: 'leadsGenerated', label: 'Leads Generated' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'qualified', label: 'Qualified' },
  { key: 'meetings', label: 'Meetings' },
]

function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

function num(v) {
  return Number(v) || 0
}

function SalesTracker() {
  const { items, create, update, remove } = useCrm('sales-daily-tracker')
  const { employees } = useLeads()
  const { user } = useAuth()
  const isManager = user?.role === 'sales-manager'

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const emptyForm = { date: todayISO(), leadsGenerated: 0, contacted: 0, qualified: 0, meetings: 0, note: '' }
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const [filterEmployee, setFilterEmployee] = useState('')

  const employeeName = (id) => employees.find((e) => e.id === id)?.name ?? id
  const todaysOwnRecord = useMemo(
    () => items.find((r) => r.employeeId === user?.employeeId && r.date === todayISO()),
    [items, user]
  )

  const rows = useMemo(() => {
    const list = filterEmployee ? items.filter((r) => r.employeeId === filterEmployee) : items
    return [...list].sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  }, [items, filterEmployee])

  const totals = useMemo(
    () => rows.reduce((acc, r) => {
      FIELDS.forEach((f) => { acc[f.key] = (acc[f.key] || 0) + num(r[f.key]) })
      return acc
    }, {}),
    [rows]
  )

  function openToday() {
    if (todaysOwnRecord) {
      setEditing(todaysOwnRecord)
      setForm({
        date: todaysOwnRecord.date,
        leadsGenerated: todaysOwnRecord.leadsGenerated ?? 0,
        contacted: todaysOwnRecord.contacted ?? 0,
        qualified: todaysOwnRecord.qualified ?? 0,
        meetings: todaysOwnRecord.meetings ?? 0,
        note: todaysOwnRecord.note || '',
      })
    } else {
      setEditing(null)
      setForm(emptyForm)
    }
    setError('')
    setOpen(true)
  }

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    const body = {
      ...form,
      leadsGenerated: num(form.leadsGenerated),
      contacted: num(form.contacted),
      qualified: num(form.qualified),
      meetings: num(form.meetings),
    }
    try {
      if (editing) await update(editing.id, body)
      else await create({ ...body, employeeId: user.employeeId })
      setOpen(false)
    } catch (err) {
      setError(err.message || 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  async function removeRow(row) {
    await remove(row.id)
  }

  return (
    <div className="insights-page">
      <PageHeader title="Sales Tracker" subtitle="Daily leads generated, contacted, qualified and meetings per executive">
        <button type="button" className="btn btn--primary" onClick={openToday}>
          <PlusIcon /> {todaysOwnRecord ? "Update Today's Numbers" : "Add Today's Numbers"}
        </button>
      </PageHeader>

      {isManager && (
        <div className="insights-tiles">
          <StatTile label="Leads Generated" value={fmtNum(totals.leadsGenerated)} />
          <StatTile label="Contacted" value={fmtNum(totals.contacted)} />
          <StatTile label="Qualified" value={fmtNum(totals.qualified)} />
          <StatTile label="Meetings" value={fmtNum(totals.meetings)} />
        </div>
      )}

      <Section title={isManager ? 'All Entries' : 'My Entries'}>
        {isManager && (
          <div className="insights-toolbar" style={{ marginBottom: '0.5rem' }}>
            <select className="hr-select" value={filterEmployee} onChange={(e) => setFilterEmployee(e.target.value)}>
              <option value="">All executives</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
        )}
        <div className="data-table-wrap__scroll">
          <table className="data-table">
            <thead>
              <tr>
                {isManager && <th>Executive</th>}
                <th>Date</th>
                <th>Leads Generated</th>
                <th>Contacted</th>
                <th>Qualified</th>
                <th>Meetings</th>
                <th>Note</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  {isManager && <td className="data-table__primary">{employeeName(r.employeeId)}</td>}
                  <td className="data-table__muted">{fmtDate(r.date, { year: 'numeric', month: 'short', day: 'numeric' })}</td>
                  <td className="data-table__strong">{num(r.leadsGenerated)}</td>
                  <td className="data-table__muted">{num(r.contacted)}</td>
                  <td className="data-table__muted">{num(r.qualified)}</td>
                  <td className="data-table__muted">{num(r.meetings)}</td>
                  <td className="data-table__secondary">{r.note || '—'}</td>
                  <td>
                    {(isManager || r.employeeId === user?.employeeId) && (
                      <button type="button" className="data-table__link hr-row-actions__delete" onClick={() => removeRow(r)}>Delete</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <div className="data-table__empty">No entries yet. Add today's numbers to get started.</div>}
        </div>
      </Section>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Update Today's Numbers" : "Add Today's Numbers"}
        footer={
          <>
            <button className="btn btn--ghost btn--block" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" form="tracker-form" className="btn btn--primary btn--block" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          </>
        }
      >
        <form id="tracker-form" onSubmit={submit} noValidate>
          <div className="field">
            <label>Date</label>
            <input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} disabled={!!editing} />
          </div>
          <div className="form-grid">
            {FIELDS.map((f) => (
              <div className="field" key={f.key}>
                <label>{f.label}</label>
                <input type="number" min="0" value={form[f.key]} onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))} />
              </div>
            ))}
          </div>
          <div className="field">
            <label>Note</label>
            <input value={form.note} onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))} placeholder="Optional" />
          </div>
          {error && <p className="field__error">{error}</p>}
        </form>
      </Drawer>
    </div>
  )
}

export default SalesTracker
