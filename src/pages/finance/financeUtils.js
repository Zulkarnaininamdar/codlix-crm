// Shared helpers for the Finance pages (sales manager only).

export const EXPENSE_CATEGORIES = [
  'AI Tools & Subscriptions',
  'Rent',
  'Utilities (Electricity, Internet, Phone)',
  'Marketing & Ads',
  'Software & Tools',
  'Office Supplies',
  'Travel',
  'Equipment',
  'Taxes & Fees',
  'Other',
]

export const INCOME_CATEGORIES = ['Client Payment', 'Project Advance', 'Retainer', 'Other']

export const CAPITAL_CATEGORIES = ['Opening Balance', 'Owner Investment', 'Loan', 'Other']

export const PAYMENT_MODES = ['Bank Transfer', 'UPI', 'Cash', 'Card', 'Cheque']

export const TYPE_LABELS = {
  income: 'Income',
  expense: 'Expense',
  capital: 'Money Added',
}

export function categoriesFor(type) {
  if (type === 'income') return INCOME_CATEGORIES
  if (type === 'capital') return CAPITAL_CATEGORIES
  return EXPENSE_CATEGORIES
}

export function amountOf(record) {
  return Number(record?.amount) || 0
}

export function inr(n) {
  const v = Math.round(Number(n) || 0)
  return `${v < 0 ? '-' : ''}₹${Math.abs(v).toLocaleString('en-IN')}`
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

/** "YYYY-MM" for a date string or Date. */
export function monthOf(value) {
  if (!value) return ''
  return typeof value === 'string' ? value.slice(0, 7) : value.toISOString().slice(0, 7)
}

export function currentMonth() {
  return todayISO().slice(0, 7)
}

export function monthLabel(month, short = false) {
  if (!month) return '—'
  const [y, m] = month.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', short ? { month: 'short', year: '2-digit' } : { month: 'long', year: 'numeric' })
}

/** The last `count` months ending at `endMonth`, oldest first, as "YYYY-MM". */
export function lastMonths(count, endMonth = currentMonth()) {
  const [y, m] = endMonth.split('-').map(Number)
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(y, m - 1 - (count - 1 - i), 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })
}

/**
 * Money summary. Balance counts everything ever recorded: money added + income - expenses - salaries.
 * Profit leaves out money added (an investment or opening balance is not earnings).
 */
export function summarize(transactions, salaries, month) {
  const inMonth = (v) => !month || monthOf(v) === month
  const sum = (type) =>
    transactions.filter((t) => t.type === type && inMonth(t.date)).reduce((acc, t) => acc + amountOf(t), 0)
  const income = sum('income')
  const expenses = sum('expense')
  const capital = sum('capital')
  const salary = salaries.filter((s) => !month || s.month === month).reduce((acc, s) => acc + amountOf(s), 0)
  return {
    income,
    expenses,
    capital,
    salary,
    totalOut: expenses + salary,
    profit: income - expenses - salary,
    balance: capital + income - expenses - salary,
  }
}

export const FREQUENCY_LABELS = { monthly: 'Monthly', yearly: 'Yearly' }

function clampedDate(year, month, day) {
  // month is 1-12; clamp the day to the month's last day (31st -> 30th/28th), like the backend.
  const last = new Date(year, month, 0).getDate()
  return `${year}-${String(month).padStart(2, '0')}-${String(Math.min(day, last)).padStart(2, '0')}`
}

/**
 * The next autopay date not yet recorded, mirroring backend/finance.py due_periods():
 * monthly on the start date's day each month, yearly on the start date each year.
 */
export function nextAutopayDate(rec) {
  if (!rec?.startDate) return null
  const [sy, sm, sd] = rec.startDate.slice(0, 10).split('-').map(Number)
  const posted = new Set(rec.postedPeriods || [])
  let y = sy
  let m = sm
  for (let i = 0; i < 600; i += 1) {
    const yearly = rec.frequency === 'yearly'
    const period = yearly ? String(y) : `${y}-${String(m).padStart(2, '0')}`
    if (!posted.has(period)) return clampedDate(y, yearly ? sm : m, sd)
    if (yearly) y += 1
    else if (m === 12) { m = 1; y += 1 } else m += 1
  }
  return null
}

/** Monthly cost of an autopay: a yearly plan is spread over 12 months. */
export function monthlyCost(rec) {
  const amount = Number(rec?.amount) || 0
  return rec?.frequency === 'yearly' ? amount / 12 : amount
}
