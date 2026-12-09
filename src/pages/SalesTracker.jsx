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
import './SalesTracker.css'

// Numbers the executive types in. "Leads Generated" is not here: it is counted from the leads table.
const CALL_FIELDS = [
  { key: 'contacted', label: 'Contacted', hint: 'Spoke to the lead' },
  { key: 'busy', label: 'Busy' },
  { key: 'switchedOff', label: 'Switched Off' },
  { key: 'notReceived', label: "Didn't Pick Up" },
  { key: 'notInterested', label: 'Not Interested' },
]
const PIPELINE_FIELDS = [
  { key: 'qualified', label: 'Qualified' },
  { key: 'meetings', label: 'Meetings' },
]
const MANUAL_FIELDS = [...CALL_FIELDS, ...PIPELINE_FIELDS]
const ALL_FIELDS = [{ key: 'leadsGenerated', label: 'Leads Generated' }, ...MANUAL_FIELDS]

function localISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Local date (not UTC), so early-morning entries in India land on the right day. */
function todayISO() {
  return localISO(new Date())
}

/**
 * The (employee, day) pairs a lead counts towards: the day it was created, for whoever created it,
 * and the day it was assigned, for whoever received it. Leads assigned before the activity log
 * existed count for their current owner on the day they were created.
 */
function leadCredits(lead) {
  const created = String(lead.createdAt || '').slice(0, 10)
  const credits = new Set()
  if (lead.createdBy && created) credits.add(`${lead.createdBy}|${created}`)
  const assignments = (lead.activity || []).filter((e) => e.type === 'assigned' && e.to && e.at)
  if (assignments.length) {
    assignments.forEach((e) => credits.add(`${e.to}|${localISO(new Date(e.at))}`))
  } else if (lead.assignedTo && created) {
    credits.add(`${lead.assignedTo}|${created}`)
  }
  return credits
}

function num(v) {
  return Number(v) || 0
}

function SalesTracker() {
  const { items, create, update, remove } = useCrm('sales-daily-tracker')
  const { leads, employees } = useLeads()
  const { user } = useAuth()
  const isManager = user?.role === 'sales-manager'

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const emptyForm = { date: todayISO(), note: '', ...Object.fromEntries(MANUAL_FIELDS.map((f) => [f.key, 0])) }
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const [filterEmployee, setFilterEmployee] = useState('')

  const employeeName = (id) => employees.find((e) => e.id === id)?.name ?? id

  // New leads each employee got per day (added by them or assigned to them): "employeeId|YYYY-MM-DD" -> count.
  const leadCounts = useMemo(() => {
    const map = new Map()
    for (const l of leads) {
      for (const k of leadCredits(l)) map.set(k, (map.get(k) || 0) + 1)
    }
    return map
  }, [leads])
  const leadsGeneratedFor = (employeeId, date) => leadCounts.get(`${employeeId}|${date}`) || 0
  const formEmployee = editing?.employeeId ?? user?.employeeId
  const formLeadsGenerated = leadsGeneratedFor(formEmployee, form.date)
  const todaysOwnRecord = useMemo(
    () => items.find((r) => r.employeeId === user?.employeeId && r.date === todayISO()),
    [items, user]
  )

  const rows = useMemo(() => {
    const list = filterEmployee ? items.filter((r) => r.employeeId === filterEmployee) : items
    return list
      .map((r) => ({ ...r, leadsGenerated: leadCounts.get(`${r.employeeId}|${r.date}`) || 0 }))
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  }, [items, filterEmployee, leadCounts])

  const totals = useMemo(
    () => rows.reduce((acc, r) => {
      ALL_FIELDS.forEach((f) => { acc[f.key] = (acc[f.key] || 0) + num(r[f.key]) })
      return acc
    }, {}),
    [rows]
  )

  function openToday() {
    if (todaysOwnRecord) {
      setEditing(todaysOwnRecord)
      setForm({
        date: todaysOwnRecord.date,
        note: todaysOwnRecord.note || '',
        ...Object.fromEntries(MANUAL_FIELDS.map((f) => [f.key, todaysOwnRecord[f.key] ?? 0])),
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
      ...Object.fromEntries(MANUAL_FIELDS.map((f) => [f.key, num(form[f.key])])),
      // Saved for reference; the page always shows the live count from the leads table.
      leadsGenerated: formLeadsGenerated,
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
      <PageHeader title="Sales Tracker" subtitle="Daily leads, calls and outcomes per executive">
        <button type="button" className="btn btn--primary" onClick={openToday}>
          <PlusIcon /> {todaysOwnRecord ? "Update Today's Numbers" : "Add Today's Numbers"}
        </button>
      </PageHeader>

      {isManager && (
        <div className="insights-tiles">
          {ALL_FIELDS.map((f) => (
            <StatTile key={f.key} label={f.label} value={fmtNum(totals[f.key])} />
          ))}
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
                {ALL_FIELDS.map((f) => <th key={f.key}>{f.label}</th>)}
                <th>Note</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  {isManager && <td className="data-table__primary">{employeeName(r.employeeId)}</td>}
                  <td className="data-table__muted">{fmtDate(r.date, { year: 'numeric', month: 'short', day: 'numeric' })}</td>
                  {ALL_FIELDS.map((f, i) => (
                    <td key={f.key} className={i === 0 ? 'data-table__strong' : 'data-table__muted'}>{num(r[f.key])}</td>
                  ))}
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
          <div className="field">
            <label>Leads Generated</label>
            <div className="tracker-auto">
              <strong>{formLeadsGenerated}</strong>
              <span>
                Counted automatically: leads added by or assigned to {editing && editing.employeeId !== user?.employeeId ? 'this executive' : 'you'} on this date
              </span>
            </div>
          </div>

          <p className="tracker-group">Calls</p>
          <div className="form-grid">
            {CALL_FIELDS.map((f) => (
              <div className="field" key={f.key}>
                <label>{f.label}</label>
                <input type="number" min="0" value={form[f.key]} onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))} />
              </div>
            ))}
          </div>

          <p className="tracker-group">Pipeline</p>
          <div className="form-grid">
            {PIPELINE_FIELDS.map((f) => (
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
