import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import PageHeader from '../../components/common/PageHeader.jsx'
import Badge from '../../components/common/Badge.jsx'
import { useCrm } from '../../hooks/useCrm.js'
import { useLeads } from '../../context/LeadsContext.jsx'
import { Section, StatTile, fmtDate } from '../insights/insightsHelpers.jsx'
import { MILESTONE_STATE_LABELS, MILESTONE_STATE_TONES, paymentSummary } from '../projectForm.js'
import { TYPE_LABELS, amountOf, currentMonth, inr, lastMonths, monthLabel, monthOf, summarize } from './financeUtils.js'
import '../../components/common/PageHeader.css'
import '../../components/common/Button.css'
import '../../components/common/DataTable.css'
import '../insights/insights.css'
import '../hr/hr.css'
import '../../components/dashboard/ChartTooltip.css'
import './finance.css'

function MoneyTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip__label">{label}</p>
      {payload.map((entry) => (
        <p className="chart-tooltip__row" key={entry.dataKey}>
          <span className="chart-tooltip__dot" style={{ background: entry.color }} />
          {entry.name}: {inr(entry.value)}
        </p>
      ))}
    </div>
  )
}

function FinanceOverview() {
  const { items: transactions, loading: txLoading } = useCrm('finance-transactions')
  const { items: salaries, loading: salLoading } = useCrm('salary-payments')
  const { items: projects } = useCrm('projects')

  // Every unpaid project milestone, most urgent first: overdue, due, then upcoming by date.
  const projectPayments = useMemo(() => {
    const rank = { overdue: 0, due: 1, upcoming: 2 }
    return projects
      .flatMap((p) =>
        paymentSummary(p).items
          .filter((m) => m.state !== 'received' && m.amount > 0)
          .map((m) => ({ ...m, project: p }))
      )
      .sort((a, b) => rank[a.state] - rank[b.state] || (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
  }, [projects])
  const paymentsDue = projectPayments.filter((m) => m.state !== 'upcoming').reduce((acc, m) => acc + m.amount, 0)
  const paymentsUpcoming = projectPayments.filter((m) => m.state === 'upcoming').reduce((acc, m) => acc + m.amount, 0)
  const { employees } = useLeads()
  const [month, setMonth] = useState(currentMonth())

  const overall = useMemo(() => summarize(transactions, salaries), [transactions, salaries])
  const monthly = useMemo(() => summarize(transactions, salaries, month), [transactions, salaries, month])

  const trend = useMemo(
    () =>
      lastMonths(6, month).map((m) => {
        const s = summarize(transactions, salaries, m)
        return { month: monthLabel(m, true), Income: s.income, Expenses: s.expenses, Salaries: s.salary, Profit: s.profit }
      }),
    [transactions, salaries, month]
  )

  // Where this month's money went: each expense category, plus salaries as one line.
  const breakdown = useMemo(() => {
    const byCategory = {}
    transactions
      .filter((t) => t.type === 'expense' && monthOf(t.date) === month)
      .forEach((t) => {
        const key = t.category || 'Other'
        byCategory[key] = (byCategory[key] || 0) + amountOf(t)
      })
    if (monthly.salary > 0) byCategory.Salaries = monthly.salary
    const total = Object.values(byCategory).reduce((a, b) => a + b, 0)
    return Object.entries(byCategory)
      .map(([category, amount]) => ({ category, amount, share: total ? Math.round((amount / total) * 100) : 0 }))
      .sort((a, b) => b.amount - a.amount)
  }, [transactions, month, monthly.salary])

  const recent = useMemo(() => {
    const employeeName = (id) => employees.find((e) => e.id === id)?.name ?? 'Employee'
    const rows = [
      ...transactions.map((t) => ({
        id: t.id,
        date: t.date,
        kind: t.type,
        label: t.description || t.category || TYPE_LABELS[t.type],
        category: t.category,
        amount: amountOf(t),
      })),
      ...salaries.map((s) => ({
        id: s.id,
        date: s.paidOn,
        kind: 'salary',
        label: `Salary — ${employeeName(s.employeeId)} (${monthLabel(s.month, true)})`,
        category: 'Salaries',
        amount: amountOf(s),
      })),
    ]
    return rows.sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 8)
  }, [transactions, salaries, employees])

  const loading = txLoading || salLoading
  const empty = !loading && transactions.length === 0 && salaries.length === 0

  return (
    <div className="insights-page">
      <PageHeader title="Finance Overview" subtitle="Company balance, expenses, salaries and profit">
        <input type="month" className="hr-select" value={month} onChange={(e) => setMonth(e.target.value || currentMonth())} />
      </PageHeader>

      {empty && (
        <div className="finance-callout">
          <p>
            <strong>Start by adding how much money the company has today.</strong> Add it as <em>Money Added → Opening Balance</em>,
            then record income and expenses as they happen and pay salaries from the Salaries page.
          </p>
          <Link to="/finance/transactions?add=capital" className="btn btn--primary">Add Opening Balance</Link>
        </div>
      )}

      <div className="insights-tiles">
        <div className="insights-tile finance-tile--balance">
          <p className="insights-tile__label">Current Balance</p>
          <p className={`insights-tile__value${overall.balance < 0 ? ' finance-negative' : ''}`}>{inr(overall.balance)}</p>
          <p className="finance-tile__hint">All money added + income − expenses − salaries</p>
        </div>
        <StatTile label={`Income · ${monthLabel(month, true)}`} value={inr(monthly.income)} />
        <StatTile label={`Expenses + Salaries · ${monthLabel(month, true)}`} value={inr(monthly.totalOut)} />
        <div className="insights-tile">
          <p className="insights-tile__label">{monthly.profit >= 0 ? 'Profit' : 'Loss'} · {monthLabel(month, true)}</p>
          <p className={`insights-tile__value ${monthly.profit >= 0 ? 'finance-positive' : 'finance-negative'}`}>{inr(monthly.profit)}</p>
        </div>
        <div className="insights-tile">
          <p className="insights-tile__label">Client Payments Due</p>
          <p className={`insights-tile__value${paymentsDue > 0 ? ' finance-negative' : ''}`}>{inr(paymentsDue)}</p>
          <p className="finance-tile__hint">{inr(paymentsUpcoming)} more upcoming</p>
        </div>
      </div>

      <Section
        title="Client Payments to Collect"
        subtitle="Unpaid project milestones. Marking one Received adds it here as income."
        actions={<Link to="/projects" className="data-table__link">All projects</Link>}
      >
        <div className="data-table-wrap__scroll">
          <table className="data-table">
            <thead>
              <tr><th>Project</th><th>Milestone</th><th>Due</th><th>Status</th><th className="is-num">Amount</th><th /></tr>
            </thead>
            <tbody>
              {projectPayments.slice(0, 10).map((m) => (
                <tr key={`${m.project.id}-${m.id}`}>
                  <td>
                    <span className="data-table__primary">{m.project.name}</span>
                    <span className="finance-tile__hint">{m.project.client}</span>
                  </td>
                  <td className="data-table__muted">{m.name} · {m.percent}%</td>
                  <td className="data-table__muted">{m.dueDate ? fmtDate(m.dueDate, { day: 'numeric', month: 'short', year: 'numeric' }) : 'On completion'}</td>
                  <td><Badge tone={MILESTONE_STATE_TONES[m.state]}>{MILESTONE_STATE_LABELS[m.state]}</Badge></td>
                  <td className="is-num data-table__strong">{inr(m.amount)}</td>
                  <td><Link to={`/projects?payments=${m.project.id}`} className="data-table__link">Record payment</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
          {projectPayments.length === 0 && <div className="data-table__empty">No unpaid project payments.</div>}
          {projectPayments.length > 10 && <p className="finance-tile__hint">Showing 10 of {projectPayments.length}. See all on the Projects page.</p>}
        </div>
      </Section>

      <Section title="Last 6 Months" subtitle="Income against expenses and salaries, with profit or loss for each month">
        <div className="finance-chart">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={trend} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
              <CartesianGrid vertical={false} stroke="#efedea" />
              <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: '#8a8a92', fontSize: 12.5 }} />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fill: '#8a8a92', fontSize: 12 }}
                width={64}
                tickFormatter={(v) => (Math.abs(v) >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : Math.abs(v) >= 1000 ? `₹${Math.round(v / 1000)}K` : `₹${v}`)}
              />
              <Tooltip cursor={{ fill: 'rgba(100,72,244,0.06)' }} content={<MoneyTooltip />} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12.5 }} />
              <Bar dataKey="Income" fill="#2f9e6e" radius={[4, 4, 0, 0]} barSize={14} />
              <Bar dataKey="Expenses" fill="#e5484d" radius={[4, 4, 0, 0]} barSize={14} />
              <Bar dataKey="Salaries" fill="#f0a030" radius={[4, 4, 0, 0]} barSize={14} />
              <Bar dataKey="Profit" fill="#6448F4" radius={[4, 4, 0, 0]} barSize={14} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Section>

      <div className="finance-grid">
        <Section title={`Where the Money Went · ${monthLabel(month)}`}>
          <div className="data-table-wrap__scroll">
            <table className="data-table">
              <thead>
                <tr><th>Category</th><th className="is-num">Amount</th><th className="is-num">Share</th></tr>
              </thead>
              <tbody>
                {breakdown.map((b) => (
                  <tr key={b.category}>
                    <td className="data-table__primary">{b.category}</td>
                    <td className="is-num data-table__strong">{inr(b.amount)}</td>
                    <td className="is-num data-table__muted">{b.share}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {breakdown.length === 0 && <div className="data-table__empty">No expenses or salaries recorded for this month.</div>}
          </div>
        </Section>

        <Section title="Recent Activity" actions={<Link to="/finance/transactions" className="data-table__link">View all</Link>}>
          <div className="data-table-wrap__scroll">
            <table className="data-table">
              <thead>
                <tr><th>Date</th><th>Details</th><th className="is-num">Amount</th></tr>
              </thead>
              <tbody>
                {recent.map((r) => {
                  const incoming = r.kind === 'income' || r.kind === 'capital'
                  return (
                    <tr key={r.id}>
                      <td className="data-table__muted">{fmtDate(r.date, { day: 'numeric', month: 'short' })}</td>
                      <td>
                        <span className="data-table__primary">{r.label}</span>{' '}
                        <Badge tone={r.kind === 'income' ? 'soft' : r.kind === 'capital' ? 'outline' : 'neutral'}>
                          {r.kind === 'salary' ? 'Salary' : TYPE_LABELS[r.kind]}
                        </Badge>
                      </td>
                      <td className={`is-num data-table__strong ${incoming ? 'finance-positive' : 'finance-negative'}`}>
                        {incoming ? '+' : '−'}{inr(r.amount)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {recent.length === 0 && <div className="data-table__empty">Nothing recorded yet.</div>}
          </div>
        </Section>
      </div>
    </div>
  )
}

export default FinanceOverview
