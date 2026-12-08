import { useMemo, useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import Drawer from '../../components/common/Drawer.jsx'
import Badge from '../../components/common/Badge.jsx'
import { useConfirm } from '../../components/common/ConfirmProvider.jsx'
import { useCrm } from '../../hooks/useCrm.js'
import { useLeads } from '../../context/LeadsContext.jsx'
import { Section, StatTile, fmtDate } from '../insights/insightsHelpers.jsx'
import { PAYMENT_MODES, amountOf, currentMonth, inr, monthLabel, todayISO } from './financeUtils.js'
import '../../components/common/PageHeader.css'
import '../../components/common/Button.css'
import '../../components/common/DataTable.css'
import '../../components/common/Form.css'
import '../insights/insights.css'
import '../hr/hr.css'
import './finance.css'

function FinanceSalaries() {
  const { employees } = useLeads()
  const { items: payments, create, remove } = useCrm('salary-payments')
  const confirm = useConfirm()
  const [month, setMonth] = useState(currentMonth())

  const [payFor, setPayFor] = useState(null)
  const [form, setForm] = useState({ amount: '', paidOn: todayISO(), paymentMode: 'Bank Transfer', note: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const activeEmployees = useMemo(
    () => employees.filter((e) => (e.status || 'Active') !== 'Inactive').sort((a, b) => (a.name || '').localeCompare(b.name || '')),
    [employees]
  )
  const employeeName = (id) => employees.find((e) => e.id === id)?.name ?? 'Former employee'

  // The most recent amount paid to each employee, used as their usual monthly salary.
  const lastAmount = useMemo(() => {
    const latest = {}
    ;[...payments]
      .sort((a, b) => (a.month || '').localeCompare(b.month || ''))
      .forEach((p) => { latest[p.employeeId] = amountOf(p) })
    return latest
  }, [payments])

  const paidThisMonth = useMemo(() => {
    const map = {}
    payments.filter((p) => p.month === month).forEach((p) => { map[p.employeeId] = p })
    return map
  }, [payments, month])

  const rows = activeEmployees.map((e) => ({ employee: e, payment: paidThisMonth[e.id], usual: lastAmount[e.id] }))
  const paidTotal = Object.values(paidThisMonth).reduce((acc, p) => acc + amountOf(p), 0)
  const pendingRows = rows.filter((r) => !r.payment)
  const pendingEstimate = pendingRows.reduce((acc, r) => acc + (r.usual || 0), 0)

  const history = useMemo(
    () => [...payments].sort((a, b) => (b.paidOn || '').localeCompare(a.paidOn || '')),
    [payments]
  )

  function openPay(employee) {
    setPayFor(employee)
    setForm({ amount: lastAmount[employee.id] ? String(lastAmount[employee.id]) : '', paidOn: todayISO(), paymentMode: 'Bank Transfer', note: '' })
    setError('')
  }

  async function submit(e) {
    e.preventDefault()
    const amount = Number(form.amount)
    if (!(amount > 0)) {
      setError('Enter the salary amount.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await create({ employeeId: payFor.id, employeeName: payFor.name, month, amount, paidOn: form.paidOn || todayISO(), paymentMode: form.paymentMode, note: form.note })
      setPayFor(null)
    } catch (err) {
      setError(err.message || 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  async function undo(payment) {
    const ok = await confirm({
      title: 'Remove this salary payment?',
      message: `${employeeName(payment.employeeId)} — ${inr(payment.amount)} for ${monthLabel(payment.month)}. It will show as not paid again.`,
      confirmLabel: 'Remove',
      tone: 'danger',
    })
    if (ok) await remove(payment.id)
  }

  return (
    <div className="insights-page">
      <PageHeader title="Salaries" subtitle="Pay employees each month and keep a record of every salary paid">
        <input type="month" className="hr-select" value={month} onChange={(e) => setMonth(e.target.value || currentMonth())} />
      </PageHeader>

      <div className="insights-tiles">
        <StatTile label={`Paid · ${monthLabel(month, true)}`} value={inr(paidTotal)} />
        <StatTile label="Employees Paid" value={`${rows.length - pendingRows.length} of ${rows.length}`} />
        <StatTile label="Still to Pay (estimate)" value={inr(pendingEstimate)} />
      </div>

      <Section title={`Payroll · ${monthLabel(month)}`} subtitle="The amount is filled in from each employee's last salary; change it before paying if needed">
        <div className="data-table-wrap__scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Role</th>
                <th className="is-num">Usual Salary</th>
                <th>Status</th>
                <th>Paid On</th>
                <th className="is-num">Amount Paid</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map(({ employee, payment, usual }) => (
                <tr key={employee.id}>
                  <td className="data-table__primary">{employee.name}</td>
                  <td className="data-table__muted">{employee.role || '—'}</td>
                  <td className="is-num data-table__muted">{usual ? inr(usual) : '—'}</td>
                  <td>{payment ? <Badge tone="soft">Paid</Badge> : <Badge tone="warning">Not paid</Badge>}</td>
                  <td className="data-table__muted">
                    {payment ? [fmtDate(payment.paidOn, { day: 'numeric', month: 'short' }), payment.paymentMode].filter(Boolean).join(' · ') : '—'}
                  </td>
                  <td className="is-num data-table__strong">{payment ? inr(payment.amount) : '—'}</td>
                  <td>
                    {payment ? (
                      <button type="button" className="data-table__link hr-row-actions__delete" onClick={() => undo(payment)}>Undo</button>
                    ) : (
                      <button type="button" className="btn btn--primary btn--sm" onClick={() => openPay(employee)}>Pay Salary</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <div className="data-table__empty">No employees yet.</div>}
        </div>
      </Section>

      <Section title="Salary History" subtitle="Every salary payment, newest first">
        <div className="data-table-wrap__scroll">
          <table className="data-table">
            <thead>
              <tr><th>Paid On</th><th>Employee</th><th>For Month</th><th>Paid Via</th><th>Note</th><th className="is-num">Amount</th></tr>
            </thead>
            <tbody>
              {history.map((p) => (
                <tr key={p.id}>
                  <td className="data-table__muted">{fmtDate(p.paidOn, { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                  <td className="data-table__primary">{p.employeeName || employeeName(p.employeeId)}</td>
                  <td className="data-table__muted">{monthLabel(p.month)}</td>
                  <td className="data-table__muted">{p.paymentMode || '—'}</td>
                  <td className="data-table__secondary">{p.note || '—'}</td>
                  <td className="is-num data-table__strong">{inr(p.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {history.length === 0 && <div className="data-table__empty">No salaries paid yet.</div>}
        </div>
      </Section>

      <Drawer
        open={!!payFor}
        onClose={() => setPayFor(null)}
        title={payFor ? `Pay ${payFor.name} · ${monthLabel(month)}` : 'Pay Salary'}
        footer={
          <>
            <button className="btn btn--ghost btn--block" onClick={() => setPayFor(null)}>Cancel</button>
            <button type="submit" form="salary-form" className="btn btn--primary btn--block" disabled={saving}>
              {saving ? 'Saving…' : 'Mark as Paid'}
            </button>
          </>
        }
      >
        <form id="salary-form" onSubmit={submit} noValidate>
          <div className="form-grid">
            <div className="field">
              <label>Salary Amount (₹)<span className="required">*</span></label>
              <input type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} placeholder="0" autoFocus />
            </div>
            <div className="field">
              <label>Paid On</label>
              <input type="date" value={form.paidOn} onChange={(e) => setForm((p) => ({ ...p, paidOn: e.target.value }))} />
            </div>
            <div className="field">
              <label>Paid Via</label>
              <select value={form.paymentMode} onChange={(e) => setForm((p) => ({ ...p, paymentMode: e.target.value }))}>
                {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>
          <div className="field">
            <label>Note</label>
            <input value={form.note} onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))} placeholder="Optional, e.g. includes ₹2,000 bonus" />
          </div>
          {error && <p className="field__error">{error}</p>}
        </form>
      </Drawer>
    </div>
  )
}

export default FinanceSalaries
