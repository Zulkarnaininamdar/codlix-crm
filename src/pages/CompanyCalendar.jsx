import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Modal from '../components/common/Modal.jsx'
import Drawer from '../components/common/Drawer.jsx'
import PageHeader from '../components/common/PageHeader.jsx'
import Badge from '../components/common/Badge.jsx'
import { useCrm } from '../hooks/useCrm.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { useConfirm } from '../components/common/ConfirmProvider.jsx'
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from '../components/icons/Icons.jsx'
import '../components/common/PageHeader.css'
import '../components/common/Button.css'
import '../components/common/Form.css'
import '../components/common/DataTable.css'
import './insights/insights.css'
import './hr/hr.css'
import './company-calendar.css'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const EVENT_TYPES = ['Holiday', 'Company Event', 'Review Due', 'Other']

function pad(n) {
  return String(n).padStart(2, '0')
}

function dateKey(year, month, day) {
  return `${year}-${pad(month + 1)}-${pad(day)}`
}

function buildGrid(year, month) {
  const firstWeekday = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const daysInPrevMonth = new Date(year, month, 0).getDate()
  const cells = []
  for (let i = 0; i < firstWeekday; i++) {
    const day = daysInPrevMonth - firstWeekday + 1 + i
    cells.push({ day, month: month === 0 ? 11 : month - 1, year: month === 0 ? year - 1 : year, muted: true })
  }
  for (let day = 1; day <= daysInMonth; day++) cells.push({ day, month, year, muted: false })
  let nextDay = 1
  while (cells.length < 42) {
    cells.push({ day: nextDay, month: month === 11 ? 0 : month + 1, year: month === 11 ? year + 1 : year, muted: true })
    nextDay += 1
  }
  return cells
}

function CompanyCalendar() {
  const { items: meetings } = useCrm('meetings')
  const { items: events, create, remove } = useCrm('calendar-events')
  const { user } = useAuth()
  const confirm = useConfirm()
  const isManager = user?.role === 'sales-manager'

  const today = new Date()
  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth())
  const [dayView, setDayView] = useState(null)
  const [addFor, setAddFor] = useState(null)
  const [form, setForm] = useState({ title: '', type: 'Holiday', endDate: '', note: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const todayKey = dateKey(today.getFullYear(), today.getMonth(), today.getDate())
  const cells = useMemo(() => buildGrid(viewYear, viewMonth), [viewYear, viewMonth])
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })

  const itemsByDate = useMemo(() => {
    const map = {}
    meetings.forEach((m) => {
      if (!m.date) return
      ;(map[m.date] ??= []).push({ kind: 'meeting', id: m.id, title: m.title, time: m.startTime })
    })
    events.forEach((ev) => {
      if (!ev.date) return
      ;(map[ev.date] ??= []).push({ kind: 'event', id: ev.id, title: ev.title, type: ev.type, note: ev.note })
    })
    return map
  }, [meetings, events])

  function goPrev() {
    if (viewMonth === 0) { setViewMonth(11); setViewYear((y) => y - 1) } else setViewMonth((m) => m - 1)
  }
  function goNext() {
    if (viewMonth === 11) { setViewMonth(0); setViewYear((y) => y + 1) } else setViewMonth((m) => m + 1)
  }
  function goToday() {
    setViewYear(today.getFullYear())
    setViewMonth(today.getMonth())
  }

  function openAdd(key) {
    setAddFor(key)
    setForm({ title: '', type: 'Holiday', endDate: '', note: '' })
    setError('')
  }

  async function submit(e) {
    e.preventDefault()
    if (!form.title.trim()) {
      setError('Title is required.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await create({ ...form, title: form.title.trim(), date: addFor })
      setAddFor(null)
    } catch (err) {
      setError(err.message || 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  async function removeEvent(ev) {
    if (!(await confirm({ title: `Delete "${ev.title}"?`, message: 'This cannot be undone.', confirmLabel: 'Delete', tone: 'danger' }))) return
    await remove(ev.id)
    setDayView(null)
  }

  const dayItems = dayView ? (itemsByDate[dayView] ?? []) : []

  return (
    <div className="insights-page">
      <PageHeader title="Company Calendar" subtitle="Sales meetings and HR events in one place" />

      <div className="company-calendar">
        <div className="company-calendar__head">
          <h2 className="company-calendar__title">{monthLabel}</h2>
          <div className="company-calendar__legend">
            <span><i className="company-calendar__dot company-calendar__dot--meeting" /> Meeting</span>
            <span><i className="company-calendar__dot company-calendar__dot--event" /> HR Event</span>
          </div>
          <div className="company-calendar__nav">
            <button type="button" className="btn btn--secondary btn--sm" onClick={goToday}>Today</button>
            <button type="button" className="company-calendar__nav-btn" onClick={goPrev} aria-label="Previous month"><ChevronLeftIcon /></button>
            <button type="button" className="company-calendar__nav-btn" onClick={goNext} aria-label="Next month"><ChevronRightIcon /></button>
          </div>
        </div>

        <div className="company-calendar__grid">
          {WEEKDAYS.map((w) => <div className="company-calendar__weekday" key={w}>{w}</div>)}
          {cells.map((cell) => {
            const key = dateKey(cell.year, cell.month, cell.day)
            const dayItemsForCell = itemsByDate[key] ?? []
            const isToday = key === todayKey
            return (
              <div key={key} className={`company-calendar__cell${cell.muted ? ' is-muted' : ''}${isToday ? ' is-today' : ''}`}>
                <div className="company-calendar__cell-head">
                  <span className="company-calendar__day-num">{cell.day}</span>
                  {isManager && (
                    <button type="button" className="company-calendar__add" onClick={() => openAdd(key)} aria-label={`Add event on ${key}`}>
                      <PlusIcon />
                    </button>
                  )}
                </div>
                <div className="company-calendar__items">
                  {dayItemsForCell.slice(0, 3).map((it) => (
                    <span key={`${it.kind}-${it.id}`} className={`company-calendar__pill company-calendar__pill--${it.kind}`}>{it.title}</span>
                  ))}
                  {dayItemsForCell.length > 3 && (
                    <button type="button" className="company-calendar__more" onClick={() => setDayView(key)}>+{dayItemsForCell.length - 3} more</button>
                  )}
                  {dayItemsForCell.length > 0 && dayItemsForCell.length <= 3 && (
                    <button type="button" className="company-calendar__more" onClick={() => setDayView(key)}>Details</button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <Modal open={!!dayView} onClose={() => setDayView(null)} title={dayView || ''}>
        {dayItems.length === 0 ? <p className="insights-note">Nothing on this day.</p> : (
          <ul className="company-calendar__day-list">
            {dayItems.map((it) => (
              <li key={`${it.kind}-${it.id}`}>
                <div>
                  <Badge tone={it.kind === 'meeting' ? 'medium' : 'soft'}>{it.kind === 'meeting' ? 'Meeting' : it.type}</Badge>
                  <p className="data-table__primary">{it.title}</p>
                  {it.time && <p className="data-table__secondary">{it.time}</p>}
                  {it.note && <p className="data-table__secondary">{it.note}</p>}
                </div>
                {it.kind === 'meeting' ? (
                  <Link to="/meetings" className="data-table__link">Open</Link>
                ) : isManager && (
                  <button type="button" className="data-table__link hr-row-actions__delete" onClick={() => removeEvent(it)}>Delete</button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Modal>

      <Drawer
        open={!!addFor}
        onClose={() => setAddFor(null)}
        title={`Add Event — ${addFor || ''}`}
        footer={
          <>
            <button className="btn btn--ghost btn--block" onClick={() => setAddFor(null)}>Cancel</button>
            <button type="submit" form="calendar-event-form" className="btn btn--primary btn--block" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          </>
        }
      >
        <form id="calendar-event-form" onSubmit={submit} noValidate>
          <div className="field">
            <label>Title</label>
            <input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} placeholder="e.g. Diwali Holiday" />
          </div>
          <div className="field">
            <label>Type</label>
            <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}>
              {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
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

export default CompanyCalendar
