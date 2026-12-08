import { useState } from 'react'
import Drawer from '../components/common/Drawer.jsx'
import Badge from '../components/common/Badge.jsx'
import { useConfirm } from '../components/common/ConfirmProvider.jsx'
import { MILESTONE_STATE_LABELS, MILESTONE_STATE_TONES, inrAmount, paymentSummary } from './projectForm.js'

const PAYMENT_MODES = ['Bank Transfer', 'UPI', 'Cash', 'Cheque', 'Card']

function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

/**
 * A project's payment schedule: mark each milestone received (it then shows in Finance as
 * income, dated the day received) or undo it. `onSave(milestones)` patches the project.
 */
function ProjectPayments({ project, onClose, onSave }) {
  const confirm = useConfirm()
  const [receiving, setReceiving] = useState(null)
  const [form, setForm] = useState({ receivedOn: todayISO(), receivedAmount: '', paymentMode: 'Bank Transfer' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const summary = project ? paymentSummary(project) : null

  function startReceive(m) {
    setReceiving(m.id)
    setForm({ receivedOn: todayISO(), receivedAmount: String(m.amount || ''), paymentMode: 'Bank Transfer' })
    setError('')
  }

  async function save(milestones) {
    setSaving(true)
    setError('')
    try {
      await onSave(milestones)
      setReceiving(null)
    } catch (err) {
      setError(err.message || 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  async function confirmReceive(m) {
    const amount = Number(form.receivedAmount)
    if (!(amount > 0)) return setError('Enter the amount received.')
    await save(
      project.milestones.map((x) =>
        x.id === m.id
          ? { ...x, status: 'received', receivedOn: form.receivedOn || todayISO(), receivedAmount: amount, paymentMode: form.paymentMode }
          : x
      )
    )
  }

  async function undo(m) {
    const ok = await confirm({
      title: `Undo "${m.name}" payment?`,
      message: `${inrAmount(m.amount)} will be removed from Finance income and the milestone will show as not paid again.`,
      confirmLabel: 'Undo',
      tone: 'danger',
    })
    if (ok) await save(project.milestones.map((x) => (x.id === m.id ? { ...x, status: 'pending' } : x)))
  }

  return (
    <Drawer open={!!project} onClose={onClose} title={project ? `Payments · ${project.name}` : 'Payments'} width="560px">
      {project && (
        <div className="project-payments">
          <div className="project-payments__summary">
            <div><span>Price</span><strong>{inrAmount(summary.price)}</strong></div>
            <div><span>Received</span><strong className="is-good">{inrAmount(summary.received)}</strong></div>
            <div><span>Balance</span><strong>{inrAmount(summary.pending)}</strong></div>
            <div><span>Due now</span><strong className={summary.due ? 'is-bad' : ''}>{inrAmount(summary.due)}</strong></div>
          </div>
          {summary.price > 0 && (
            <div className="project-payments__bar" title={`${Math.round((summary.received / summary.price) * 100)}% received`}>
              <div style={{ width: `${Math.min(100, (summary.received / summary.price) * 100)}%` }} />
            </div>
          )}

          {summary.items.length === 0 && (
            <p className="project-income-hint">No payment schedule yet. Edit the project to add one.</p>
          )}

          <ul className="project-payments__list">
            {summary.items.map((m) => (
              <li key={m.id} className="project-payments__item">
                <div className="project-payments__row">
                  <div>
                    <p className="project-payments__name">{m.name} <span>· {m.percent}%</span></p>
                    <p className="project-payments__meta">
                      {m.state === 'received'
                        ? `Received ${m.receivedOn} · ${m.paymentMode || ''}`
                        : m.dueDate
                          ? `Due ${m.dueDate}`
                          : 'No due date — due when the project is completed'}
                    </p>
                  </div>
                  <div className="project-payments__right">
                    <strong>{inrAmount(m.amount)}</strong>
                    <Badge tone={MILESTONE_STATE_TONES[m.state]}>{MILESTONE_STATE_LABELS[m.state]}</Badge>
                    {m.state === 'received' ? (
                      <button type="button" className="data-table__link projects-row-actions__delete" onClick={() => undo(m)} disabled={saving}>Undo</button>
                    ) : receiving !== m.id ? (
                      <button type="button" className="btn btn--primary btn--sm" onClick={() => startReceive(m)}>Mark Received</button>
                    ) : null}
                  </div>
                </div>

                {receiving === m.id && (
                  <div className="project-payments__receive">
                    <div className="field">
                      <label>Received On</label>
                      <input type="date" value={form.receivedOn} onChange={(e) => setForm((p) => ({ ...p, receivedOn: e.target.value }))} />
                    </div>
                    <div className="field">
                      <label>Amount (₹)</label>
                      <input type="number" min="0" value={form.receivedAmount} onChange={(e) => setForm((p) => ({ ...p, receivedAmount: e.target.value }))} />
                    </div>
                    <div className="field">
                      <label>Paid Via</label>
                      <select value={form.paymentMode} onChange={(e) => setForm((p) => ({ ...p, paymentMode: e.target.value }))}>
                        {PAYMENT_MODES.map((x) => <option key={x} value={x}>{x}</option>)}
                      </select>
                    </div>
                    <div className="project-payments__receive-actions">
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => setReceiving(null)} disabled={saving}>Cancel</button>
                      <button type="button" className="btn btn--primary btn--sm" onClick={() => confirmReceive(m)} disabled={saving}>
                        {saving ? 'Saving…' : 'Confirm — add to Finance'}
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
          {error && <p className="field__error">{error}</p>}
        </div>
      )}
    </Drawer>
  )
}

export default ProjectPayments
