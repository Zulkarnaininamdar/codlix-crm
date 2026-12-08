import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader.jsx'
import Drawer from '../../components/common/Drawer.jsx'
import Badge from '../../components/common/Badge.jsx'
import { useConfirm } from '../../components/common/ConfirmProvider.jsx'
import { useCrm } from '../../hooks/useCrm.js'
import AutopaySection from './AutopaySection.jsx'
import { PlusIcon } from '../../components/icons/Icons.jsx'
import { Section, StatTile, fmtDate } from '../insights/insightsHelpers.jsx'
import {
  PAYMENT_MODES,
  TYPE_LABELS,
  amountOf,
  categoriesFor,
  inr,
  monthLabel,
  monthOf,
  todayISO,
} from './financeUtils.js'
import '../../components/common/PageHeader.css'
import '../../components/common/Button.css'
import '../../components/common/DataTable.css'
import '../../components/common/Form.css'
import '../insights/insights.css'
import '../hr/hr.css'
import './finance.css'

function emptyForm(type = 'expense') {
  return { type, category: categoriesFor(type)[0], amount: '', date: todayISO(), paymentMode: 'Bank Transfer', description: '' }
}

function FinanceTransactions() {
  const { items, create, update, remove, reload } = useCrm('finance-transactions')
  const confirm = useConfirm()
  const [searchParams, setSearchParams] = useSearchParams()

  const [typeFilter, setTypeFilter] = useState('')
  const [monthFilter, setMonthFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [query, setQuery] = useState('')

  // /finance/transactions?add=capital (from the overview's "Add Opening Balance") opens the form directly.
  const addParam = searchParams.get('add')
  const initialAdd = addParam && TYPE_LABELS[addParam] ? addParam : null
  const [open, setOpen] = useState(!!initialAdd)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(() =>
    initialAdd ? { ...emptyForm(initialAdd), description: initialAdd === 'capital' ? 'Opening balance' : '' } : emptyForm()
  )
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // Drop ?add= from the URL once used, so a refresh doesn't reopen the form.
  useEffect(() => {
    if (addParam) setSearchParams({}, { replace: true })
  }, [addParam, setSearchParams])

  const categories = useMemo(
    () => [...new Set(items.map((t) => t.category).filter(Boolean))].sort(),
    [items]
  )

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items
      .filter((t) => !typeFilter || t.type === typeFilter)
      .filter((t) => !monthFilter || monthOf(t.date) === monthFilter)
      .filter((t) => !categoryFilter || t.category === categoryFilter)
      .filter((t) => !q || `${t.description ?? ''} ${t.category ?? ''} ${t.paymentMode ?? ''}`.toLowerCase().includes(q))
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  }, [items, typeFilter, monthFilter, categoryFilter, query])

  const totals = useMemo(() => {
    const sum = (type) => rows.filter((t) => t.type === type).reduce((acc, t) => acc + amountOf(t), 0)
    return { income: sum('income'), expense: sum('expense'), capital: sum('capital') }
  }, [rows])

  function set(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function setType(type) {
    setForm((prev) => ({ ...prev, type, category: categoriesFor(type)[0] }))
  }

  function openNew(type) {
    setEditing(null)
    setForm(emptyForm(type))
    setError('')
    setOpen(true)
  }

  function openEdit(row) {
    setEditing(row)
    setForm({
      type: row.type,
      category: row.category || categoriesFor(row.type)[0],
      amount: String(row.amount ?? ''),
      date: row.date || todayISO(),
      paymentMode: row.paymentMode || 'Bank Transfer',
      description: row.description || '',
    })
    setError('')
    setOpen(true)
  }

  async function submit(e) {
    e.preventDefault()
    const amount = Number(form.amount)
    if (!(amount > 0)) {
      setError('Enter an amount greater than 0.')
      return
    }
    if (!form.date) {
      setError('Pick a date.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const body = { ...form, amount }
      if (editing) await update(editing.id, body)
      else await create(body)
      setOpen(false)
    } catch (err) {
      setError(err.message || 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  async function removeRow(row) {
    const ok = await confirm({
      title: 'Delete this entry?',
      message: `${TYPE_LABELS[row.type]} of ${inr(row.amount)} on ${fmtDate(row.date, { day: 'numeric', month: 'short', year: 'numeric' })}. This cannot be undone.`,
      confirmLabel: 'Delete',
      tone: 'danger',
    })
    if (ok) await remove(row.id)
  }

  const filtered = typeFilter || monthFilter || categoryFilter || query

  return (
    <div className="insights-page">
      <PageHeader title="Expenses & Income" subtitle="Record every rupee that comes in or goes out of the company">
        <button type="button" className="btn btn--ghost" onClick={() => openNew('income')}>
          <PlusIcon /> Add Income
        </button>
        <button type="button" className="btn btn--primary" onClick={() => openNew('expense')}>
          <PlusIcon /> Add Expense
        </button>
      </PageHeader>

      <div className="insights-tiles">
        <StatTile label={filtered ? 'Income (filtered)' : 'Total Income'} value={inr(totals.income)} />
        <StatTile label={filtered ? 'Expenses (filtered)' : 'Total Expenses'} value={inr(totals.expense)} />
        <StatTile label={filtered ? 'Money Added (filtered)' : 'Money Added'} value={inr(totals.capital)} />
      </div>

      <AutopaySection onPosted={reload} />

      <Section
        title="All Entries"
        subtitle="Salaries are recorded on the Salaries page and are not listed here"
        actions={
          <button type="button" className="data-table__link" onClick={() => openNew('capital')}>
            + Add money to the company (opening balance / investment)
          </button>
        }
      >
        <div className="insights-toolbar finance-toolbar">
          <input className="hr-select" placeholder="Search description…" value={query} onChange={(e) => setQuery(e.target.value)} />
          <select className="hr-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="">All types</option>
            {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select className="hr-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input type="month" className="hr-select" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} />
          {filtered && (
            <button
              type="button"
              className="data-table__link"
              onClick={() => { setTypeFilter(''); setMonthFilter(''); setCategoryFilter(''); setQuery('') }}
            >
              Clear filters
            </button>
          )}
        </div>
        <div className="data-table-wrap__scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Category</th>
                <th>Description</th>
                <th>Paid Via</th>
                <th className="is-num">Amount</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => {
                const incoming = t.type !== 'expense'
                return (
                  <tr key={t.id}>
                    <td className="data-table__muted">{fmtDate(t.date, { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                    <td>
                      <Badge tone={t.type === 'income' ? 'soft' : t.type === 'capital' ? 'outline' : 'neutral'}>{TYPE_LABELS[t.type] ?? t.type}</Badge>
                    </td>
                    <td className="data-table__primary">{t.category || '—'}</td>
                    <td className="data-table__secondary">
                      {t.description || '—'}
                      {t.autopayId && <> <Badge tone="outline">Autopay</Badge></>}
                    </td>
                    <td className="data-table__muted">{t.paymentMode || '—'}</td>
                    <td className={`is-num data-table__strong ${incoming ? 'finance-positive' : 'finance-negative'}`}>
                      {incoming ? '+' : '−'}{inr(t.amount)}
                    </td>
                    <td>
                      <div className="hr-row-actions">
                        <button type="button" className="data-table__link" onClick={() => openEdit(t)}>Edit</button>
                        <button type="button" className="data-table__link hr-row-actions__delete" onClick={() => removeRow(t)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {rows.length === 0 && (
            <div className="data-table__empty">
              {items.length === 0 ? 'No entries yet. Add an expense or income to get started.' : 'No entries match these filters.'}
            </div>
          )}
        </div>
        {monthFilter && <p className="finance-tile__hint">Showing {monthLabel(monthFilter)}.</p>}
      </Section>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${TYPE_LABELS[form.type]}` : `Add ${TYPE_LABELS[form.type]}`}
        footer={
          <>
            <button className="btn btn--ghost btn--block" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" form="finance-form" className="btn btn--primary btn--block" disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </button>
          </>
        }
      >
        <form id="finance-form" onSubmit={submit} noValidate>
          <div className="field">
            <label>Type</label>
            <div className="finance-type-switch">
              {Object.entries(TYPE_LABELS).map(([k, v]) => (
                <button key={k} type="button" className={`finance-type-switch__btn${form.type === k ? ' is-active' : ''}`} onClick={() => setType(k)}>
                  {v}
                </button>
              ))}
            </div>
            {form.type === 'capital' && (
              <span className="finance-tile__hint">Money put into the company (opening balance, investment, loan). It increases the balance but is not counted as profit.</span>
            )}
          </div>
          <div className="form-grid">
            <div className="field">
              <label>Amount (₹)<span className="required">*</span></label>
              <input type="number" min="0" step="0.01" value={form.amount} onChange={(e) => set('amount', e.target.value)} placeholder="0" autoFocus />
            </div>
            <div className="field">
              <label>Date<span className="required">*</span></label>
              <input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
            </div>
            <div className="field">
              <label>Category</label>
              <select value={form.category} onChange={(e) => set('category', e.target.value)}>
                {categoriesFor(form.type).map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="field">
              <label>{form.type === 'expense' ? 'Paid Via' : 'Received Via'}</label>
              <select value={form.paymentMode} onChange={(e) => set('paymentMode', e.target.value)}>
                {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>
          <div className="field">
            <label>Description</label>
            <input
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              placeholder={form.type === 'income' ? 'e.g. Website project — Umbrella Furnishings' : form.type === 'capital' ? 'e.g. Opening balance' : 'e.g. Office rent for December'}
            />
          </div>
          {error && <p className="field__error">{error}</p>}
        </form>
      </Drawer>
    </div>
  )
}

export default FinanceTransactions
