import { useMemo, useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import Drawer from '../../components/common/Drawer.jsx'
import Badge from '../../components/common/Badge.jsx'
import { useConfirm } from '../../components/common/ConfirmProvider.jsx'
import { useCrm } from '../../hooks/useCrm.js'
import { useLeads } from '../../context/LeadsContext.jsx'
import { Section, StatTile, fmtDate } from '../insights/insightsHelpers.jsx'
import { TrashIcon } from '../../components/icons/Icons.jsx'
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
  const salariesApi = useCrm('employee-salaries')
  const exclusionsApi = useCrm('payroll-exclusions')
  const confirm = useConfirm()
  const [month, setMonth] = useState(currentMonth())

  const [payFor, setPayFor] = useState(null)
  const [form, setForm] = useState({ amount: '', paidOn: todayISO(), paymentMode: 'Bank Transfer', note: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // Fixed-salary form: salaryFor is the employee being edited; salaryRecord is their existing row, if any.
  const [salaryFor, setSalaryFor] = useState(null)
  const [salaryForm, setSalaryForm] = useState({ amount: '', note: '' })
  const [salaryError, setSalaryError] = useState('')
  const [salarySaving, setSalarySaving] = useState(false)

  // employeeId -> exclusion row, for employees taken off this page.
  const excluded = useMemo(() => {
    const map = {}
    exclusionsApi.items.forEach((x) => { map[x.employeeId] = x })
    return map
  }, [exclusionsApi.items])

  const sortedEmployees = useMemo(
    () => employees.filter((e) => (e.status || 'Active') !== 'Inactive').sort((a, b) => (a.name || '').localeCompare(b.name || '')),
    [employees]
  )
  const activeEmployees = sortedEmployees.filter((e) => !excluded[e.id])
  const removedEmployees = sortedEmployees.filter((e) => excluded[e.id])
  const employeeName = (id) => employees.find((e) => e.id === id)?.name ?? 'Former employee'

  // Each employee's fixed monthly salary, as set on this page.
  const fixedSalary = useMemo(() => {
    const map = {}
    salariesApi.items.forEach((r) => { map[r.employeeId] = r })
    return map
  }, [salariesApi.items])

  // The most recent amount paid to each employee: the fallback when no fixed salary is set.
  const lastAmount = useMemo(() => {
    const latest = {}
    ;[...payments]
      .sort((a, b) => (a.month || '').localeCompare(b.month || ''))
      .forEach((p) => { latest[p.employeeId] = amountOf(p) })
    return latest
  }, [payments])

  const usualFor = (id) => (fixedSalary[id] ? amountOf(fixedSalary[id]) : lastAmount[id])

  const paidThisMonth = useMemo(() => {
    const map = {}
    payments.filter((p) => p.month === month).forEach((p) => { map[p.employeeId] = p })
    return map
  }, [payments, month])

  const rows = activeEmployees.map((e) => ({ employee: e, payment: paidThisMonth[e.id], usual: usualFor(e.id), fixed: fixedSalary[e.id] }))
  const monthlyPayroll = rows.reduce((acc, r) => acc + (r.fixed ? amountOf(r.fixed) : 0), 0)
  // Totals cover payroll employees only; a removed employee's past payments stay in the history below.
  const paidTotal = rows.reduce((acc, r) => acc + (r.payment ? amountOf(r.payment) : 0), 0)
  const pendingRows = rows.filter((r) => !r.payment)
  const pendingEstimate = pendingRows.reduce((acc, r) => acc + (r.usual || 0), 0)

  const history = useMemo(
    () => [...payments].sort((a, b) => (b.paidOn || '').localeCompare(a.paidOn || '')),
    [payments]
  )

  function openPay(employee) {
    setPayFor(employee)
    const usual = usualFor(employee.id)
    setForm({ amount: usual ? String(usual) : '', paidOn: todayISO(), paymentMode: 'Bank Transfer', note: '' })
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

  function openSalary(employee) {
    const existing = fixedSalary[employee.id]
    setSalaryFor(employee)
    setSalaryForm({ amount: existing ? String(existing.amount) : '', note: existing?.note || '' })
    setSalaryError('')
  }

  async function saveSalary(e) {
    e.preventDefault()
    const amount = Number(salaryForm.amount)
    if (!(amount > 0)) {
      setSalaryError('Enter the monthly salary.')
      return
    }
    setSalarySaving(true)
    setSalaryError('')
    try {
      const existing = fixedSalary[salaryFor.id]
      const body = { employeeId: salaryFor.id, employeeName: salaryFor.name, amount, note: salaryForm.note }
      if (existing) await salariesApi.update(existing.id, body)
      else await salariesApi.create(body)
      setSalaryFor(null)
    } catch (err) {
      setSalaryError(err.message || 'Could not save.')
    } finally {
      setSalarySaving(false)
    }
  }

  async function removeSalary(employee) {
    const existing = fixedSalary[employee.id]
    if (!existing) return
    const ok = await confirm({
      title: 'Remove this salary?',
      message: `${employee.name}'s monthly salary of ${inr(existing.amount)} will be removed. Salaries already paid stay in the history.`,
      confirmLabel: 'Remove',
      tone: 'danger',
    })
    if (ok) await salariesApi.remove(existing.id)
  }

  async function removeFromPayroll(employee) {
    const ok = await confirm({
      title: 'Remove from payroll?',
      message: `${employee.name} will no longer be listed on the Salaries page. Their login and CRM account are not touched, past salary payments stay in the history, and you can add them back any time.`,
      confirmLabel: 'Remove',
      tone: 'danger',
    })
    if (ok) await exclusionsApi.create({ employeeId: employee.id, employeeName: employee.name })
  }

  async function addBackToPayroll(employee) {
    const row = excluded[employee.id]
    if (row) await exclusionsApi.remove(row.id)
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
        <StatTile label="Monthly Payroll" value={inr(monthlyPayroll)} />
        <StatTile label={`Paid · ${monthLabel(month, true)}`} value={inr(paidTotal)} />
        <StatTile label="Employees Paid" value={`${rows.length - pendingRows.length} of ${rows.length}`} />
        <StatTile label="Still to Pay (estimate)" value={inr(pendingEstimate)} />
      </div>

      <Section title={`Payroll · ${monthLabel(month)}`} subtitle="Set each employee's monthly salary once; Pay Salary fills it in and you can change it before paying">
        <div className="data-table-wrap__scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Role</th>
                <th className="is-num">Monthly Salary</th>
                <th>Status</th>
                <th>Paid On</th>
                <th className="is-num">Amount Paid</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map(({ employee, payment, fixed }) => (
                <tr key={employee.id}>
                  <td className="data-table__primary">{employee.name}</td>
                  <td className="data-table__muted">{employee.role || '—'}</td>
                  <td className="is-num">
                    {fixed ? (
                      <div className="finance-salary-cell">
                        <span className="data-table__strong">{inr(fixed.amount)}</span>
                        <span className="finance-salary-cell__actions">
                          <button type="button" className="data-table__link" onClick={() => openSalary(employee)}>Edit</button>
                          <button type="button" className="data-table__link hr-row-actions__delete" onClick={() => removeSalary(employee)}>Remove</button>
                        </span>
                      </div>
                    ) : (
                      <button type="button" className="data-table__link" onClick={() => openSalary(employee)}>+ Add salary</button>
                    )}
                  </td>
                  <td>{payment ? <Badge tone="soft">Paid</Badge> : <Badge tone="warning">Not paid</Badge>}</td>
                  <td className="data-table__muted">
                    {payment ? [fmtDate(payment.paidOn, { day: 'numeric', month: 'short' }), payment.paymentMode].filter(Boolean).join(' · ') : '—'}
                  </td>
                  <td className="is-num data-table__strong">{payment ? inr(payment.amount) : '—'}</td>
                  <td>
                    <div className="finance-row-actions">
                      {payment ? (
                        <button type="button" className="data-table__link hr-row-actions__delete" onClick={() => undo(payment)}>Undo</button>
                      ) : (
                        <button type="button" className="btn btn--primary btn--sm" onClick={() => openPay(employee)}>Pay Salary</button>
                      )}
                      <button
                        type="button"
                        className="finance-icon-btn"
                        onClick={() => removeFromPayroll(employee)}
                        title="Remove from payroll"
                        aria-label={`Remove ${employee.name} from payroll`}
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <div className="data-table__empty">No employees on payroll.</div>}
        </div>
        {removedEmployees.length > 0 && (
          <div className="finance-removed">
            <span className="finance-removed__label">Removed from payroll:</span>
            {removedEmployees.map((e) => (
              <span key={e.id} className="finance-removed__chip">
                {e.name}
                <button type="button" className="data-table__link" onClick={() => addBackToPayroll(e)}>Add back</button>
              </span>
            ))}
          </div>
        )}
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

      <Drawer
        open={!!salaryFor}
        onClose={() => setSalaryFor(null)}
        title={salaryFor ? `${fixedSalary[salaryFor.id] ? 'Edit' : 'Add'} Salary · ${salaryFor.name}` : 'Salary'}
        footer={
          <>
            <button className="btn btn--ghost btn--block" onClick={() => setSalaryFor(null)}>Cancel</button>
            <button type="submit" form="fixed-salary-form" className="btn btn--primary btn--block" disabled={salarySaving}>
              {salarySaving ? 'Saving…' : 'Save Salary'}
            </button>
          </>
        }
      >
        <form id="fixed-salary-form" onSubmit={saveSalary} noValidate>
          <div className="field">
            <label>Monthly Salary (₹)<span className="required">*</span></label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={salaryForm.amount}
              onChange={(e) => setSalaryForm((p) => ({ ...p, amount: e.target.value }))}
              placeholder="e.g. 25000"
              autoFocus
            />
          </div>
          <div className="field">
            <label>Note</label>
            <input
              value={salaryForm.note}
              onChange={(e) => setSalaryForm((p) => ({ ...p, note: e.target.value }))}
              placeholder="Optional, e.g. CTC 3 LPA, revised Jan 2027"
            />
          </div>
          <p className="finance-tile__hint">This is used to fill in Pay Salary each month. Changing it doesn't affect salaries already paid.</p>
          {salaryError && <p className="field__error">{salaryError}</p>}
        </form>
      </Drawer>
    </div>
  )
}

export default FinanceSalaries
