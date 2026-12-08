import { useState } from 'react'
import Drawer from '../../components/common/Drawer.jsx'
import Badge from '../../components/common/Badge.jsx'
import { useConfirm } from '../../components/common/ConfirmProvider.jsx'
import { useCrm } from '../../hooks/useCrm.js'
import { Section, fmtDate } from '../insights/insightsHelpers.jsx'
import {
  EXPENSE_CATEGORIES,
  FREQUENCY_LABELS,
  PAYMENT_MODES,
  inr,
  monthlyCost,
  nextAutopayDate,
  todayISO,
} from './financeUtils.js'

const emptyForm = {
  name: '',
  amount: '',
  frequency: 'monthly',
  startDate: todayISO(),
  category: 'AI Tools & Subscriptions',
  paymentMode: 'Card',
  note: '',
}

function scheduleText(rec) {
  if (!rec.startDate) return '—'
  const day = Number(rec.startDate.slice(8, 10))
  if (rec.frequency === 'yearly') return `Yearly on ${fmtDate(rec.startDate, { day: 'numeric', month: 'short' })}`
  const suffix = day % 10 === 1 && day !== 11 ? 'st' : day % 10 === 2 && day !== 12 ? 'nd' : day % 10 === 3 && day !== 13 ? 'rd' : 'th'
  return `Monthly on the ${day}${suffix}`
}

/**
 * Autopay: recurring expenses such as AI tools and subscriptions. The backend records each
 * payment as an expense when it comes due (backend/finance.py), so `onPosted` reloads the
 * entries list after a change that may have posted something.
 */
function AutopaySection({ onPosted }) {
  const { items, create, update, remove, reload } = useCrm('recurring-expenses')
  const confirm = useConfirm()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const list = [...items].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
  const active = list.filter((r) => r.active !== false)
  const perMonth = active.reduce((acc, r) => acc + monthlyCost(r), 0)

  function set(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function openNew() {
    setEditing(null)
    setForm({ ...emptyForm, startDate: todayISO() })
    setError('')
    setOpen(true)
  }

  function openEdit(rec) {
    setEditing(rec)
    setForm({
      name: rec.name || '',
      amount: String(rec.amount ?? ''),
      frequency: rec.frequency || 'monthly',
      startDate: rec.startDate || todayISO(),
      category: rec.category || 'AI Tools & Subscriptions',
      paymentMode: rec.paymentMode || 'Card',
      note: rec.note || '',
    })
    setError('')
    setOpen(true)
  }

  async function afterChange() {
    // Reloading the autopay list runs the backend's posting; then refresh the entries too.
    await reload()
    onPosted?.()
  }

  async function submit(e) {
    e.preventDefault()
    const amount = Number(form.amount)
    if (!form.name.trim()) return setError('Give it a name, e.g. ChatGPT Plus.')
    if (!(amount > 0)) return setError('Enter an amount greater than 0.')
    if (!form.startDate) return setError('Pick the first payment date.')
    setSaving(true)
    setError('')
    try {
      const body = { ...form, name: form.name.trim(), amount }
      if (editing) await update(editing.id, body)
      else await create({ ...body, active: true })
      setOpen(false)
      await afterChange()
    } catch (err) {
      setError(err.message || 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  async function toggle(rec) {
    await update(rec.id, { active: rec.active === false })
    await afterChange()
  }

  async function removeRec(rec) {
    const ok = await confirm({
      title: `Delete ${rec.name}?`,
      message: 'No more payments will be recorded for it. Expenses it already recorded stay in the list below.',
      confirmLabel: 'Delete',
      tone: 'danger',
    })
    if (ok) await remove(rec.id)
  }

  return (
    <>
      <Section
        title="Autopay & Subscriptions"
        subtitle={
          active.length
            ? `${active.length} active · about ${inr(perMonth)} a month. Each payment is recorded as an expense automatically on its due date.`
            : 'AI tools, software and other bills that charge automatically. Add them once and each payment is recorded as an expense on its due date.'
        }
        actions={<button type="button" className="btn btn--primary btn--sm" onClick={openNew}>+ Add Autopay</button>}
      >
        <div className="data-table-wrap__scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Category</th>
                <th>Schedule</th>
                <th>Next Payment</th>
                <th>Paid Via</th>
                <th>Status</th>
                <th className="is-num">Amount</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((r) => {
                const paused = r.active === false
                const next = nextAutopayDate(r)
                return (
                  <tr key={r.id} className={paused ? 'finance-row--muted' : undefined}>
                    <td>
                      <span className="data-table__primary">{r.name}</span>
                      {r.note && <span className="finance-tile__hint">{r.note}</span>}
                    </td>
                    <td className="data-table__muted">{r.category || '—'}</td>
                    <td className="data-table__muted">{scheduleText(r)}</td>
                    <td className="data-table__muted">
                      {paused ? '—' : next ? fmtDate(next, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                    </td>
                    <td className="data-table__muted">{r.paymentMode || '—'}</td>
                    <td>{paused ? <Badge tone="neutral">Paused</Badge> : <Badge tone="soft">Active</Badge>}</td>
                    <td className="is-num data-table__strong">
                      {inr(r.amount)}
                      <span className="finance-tile__hint">/{r.frequency === 'yearly' ? 'year' : 'month'}</span>
                    </td>
                    <td>
                      <div className="hr-row-actions">
                        <button type="button" className="data-table__link" onClick={() => openEdit(r)}>Edit</button>
                        <button type="button" className="data-table__link" onClick={() => toggle(r)}>{paused ? 'Resume' : 'Pause'}</button>
                        <button type="button" className="data-table__link hr-row-actions__delete" onClick={() => removeRec(r)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {list.length === 0 && <div className="data-table__empty">No autopay yet. Add ChatGPT, Claude, Canva, Google Workspace or any other subscription.</div>}
        </div>
      </Section>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add Autopay'}
        footer={
          <>
            <button className="btn btn--ghost btn--block" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" form="autopay-form" className="btn btn--primary btn--block" disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </button>
          </>
        }
      >
        <form id="autopay-form" onSubmit={submit} noValidate>
          <div className="field">
            <label>Name<span className="required">*</span></label>
            <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. ChatGPT Plus, Claude Pro, Canva" autoFocus />
          </div>
          <div className="form-grid">
            <div className="field">
              <label>Amount (₹)<span className="required">*</span></label>
              <input type="number" min="0" step="0.01" value={form.amount} onChange={(e) => set('amount', e.target.value)} placeholder="0" />
            </div>
            <div className="field">
              <label>Billing</label>
              <select value={form.frequency} onChange={(e) => set('frequency', e.target.value)}>
                {Object.entries(FREQUENCY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div className="field">
              <label>{editing ? 'First Payment Date' : 'First / Next Payment Date'}<span className="required">*</span></label>
              <input type="date" value={form.startDate} onChange={(e) => set('startDate', e.target.value)} />
            </div>
            <div className="field">
              <label>Paid Via</label>
              <select value={form.paymentMode} onChange={(e) => set('paymentMode', e.target.value)}>
                {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>
          <div className="field">
            <label>Category</label>
            <select value={form.category} onChange={(e) => set('category', e.target.value)}>
              {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Note</label>
            <input value={form.note} onChange={(e) => set('note', e.target.value)} placeholder="Optional, e.g. billed to company HDFC card" />
          </div>
          <p className="finance-tile__hint">
            {form.frequency === 'yearly' ? 'Charged once a year on this date.' : 'Charged every month on this day.'} A date in the past records
            every payment since then right away; pick today or a future date to start fresh.
          </p>
          {error && <p className="field__error">{error}</p>}
        </form>
      </Drawer>
    </>
  )
}

export default AutopaySection
