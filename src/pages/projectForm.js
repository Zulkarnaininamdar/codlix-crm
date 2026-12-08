// Project form state and rules, shared by Create Project and the Projects page's Edit drawer.

export const PROJECT_STATUSES = ['Planning', 'Active', 'On Hold', 'Completed', 'Cancelled']

export const MANUAL_CLIENT = '__manual__'

// ---------- Payment schedule (milestones) ----------
// Each milestone is a share of the price. It becomes Finance income only when marked
// received (backend/finance.py sync_project_payments), dated the day it was received.

export function newMilestone(name = '', percent = 0) {
  return { id: `ms-${Math.random().toString(36).slice(2, 10)}`, name, percent, dueDate: '', status: 'pending' }
}

export const PAYMENT_PRESETS = [
  { key: 'full', label: 'Full payment', parts: [['Full payment', 100]] },
  { key: 'half', label: '50 / 50', parts: [['Advance', 50], ['On completion', 50]] },
  { key: 'three', label: '20 / 40 / 40', parts: [['Advance', 20], ['Mid-project', 40], ['After deployment', 40]] },
  { key: 'thirds', label: '30 / 30 / 40', parts: [['Advance', 30], ['Design approval', 30], ['After deployment', 40]] },
]

export function presetMilestones(key) {
  const preset = PAYMENT_PRESETS.find((p) => p.key === key) ?? PAYMENT_PRESETS[0]
  return preset.parts.map(([name, percent]) => newMilestone(name, percent))
}

function num(v) {
  return Number(String(v ?? '').replace(/[^\d.]/g, '')) || 0
}

export function percentTotal(milestones) {
  return Math.round((milestones || []).reduce((acc, m) => acc + num(m.percent), 0) * 100) / 100
}

/** A milestone's worth: what was actually received once paid, else its % of the price. */
export function milestoneAmount(price, m) {
  if (m.status === 'received' && m.receivedAmount !== undefined && m.receivedAmount !== '') return num(m.receivedAmount)
  return Math.round((num(price) * num(m.percent)) / 100)
}

/**
 * received | overdue (due date passed) | due (due today, or no date and the project is
 * completed) | upcoming.
 */
export function milestoneState(m, project, today = new Date().toISOString().slice(0, 10)) {
  if (m.status === 'received') return 'received'
  if (m.dueDate) return m.dueDate < today ? 'overdue' : m.dueDate === today ? 'due' : 'upcoming'
  return project.status === 'Completed' ? 'due' : 'upcoming'
}

export const MILESTONE_STATE_LABELS = { received: 'Received', overdue: 'Overdue', due: 'Due', upcoming: 'Upcoming' }
export const MILESTONE_STATE_TONES = { received: 'soft', overdue: 'danger', due: 'warning', upcoming: 'neutral' }

/** Money summary for one project, with each milestone's amount and state. */
export function paymentSummary(project, today) {
  const price = num(project.amount)
  const items = (project.milestones || []).map((m) => ({ ...m, amount: milestoneAmount(price, m), state: milestoneState(m, project, today) }))
  const sum = (pred) => items.filter(pred).reduce((acc, m) => acc + m.amount, 0)
  return {
    price,
    items,
    received: sum((m) => m.state === 'received'),
    pending: sum((m) => m.state !== 'received'),
    due: sum((m) => m.state === 'due' || m.state === 'overdue'),
    overdue: sum((m) => m.state === 'overdue'),
  }
}

export const emptyProject = {
  name: '',
  leadId: '',
  client: '',
  clientManual: false,
  manager: '',
  startDate: new Date().toISOString().slice(0, 10),
  endDate: '',
  amount: '',
  progress: 0,
  status: 'Active',
  milestones: presetMilestones('full'),
}

/** Form state for an existing project; a client that isn't a known lead opens in manual mode. */
export function projectToForm(p, leads) {
  const lead = p.leadId ? leads.find((l) => l.id === p.leadId) : null
  return {
    name: p.name ?? '',
    leadId: lead ? lead.id : '',
    client: p.client ?? '',
    clientManual: !lead && Boolean(p.client),
    manager: p.manager ?? '',
    startDate: p.startDate ?? '',
    endDate: p.endDate ?? '',
    amount: p.amount === undefined || p.amount === null ? '' : String(p.amount).replace(/[^\d.]/g, ''),
    progress: p.progress ?? 0,
    status: p.status ?? 'Active',
    milestones: p.milestones?.length ? p.milestones.map((m) => ({ ...m })) : presetMilestones('full'),
  }
}

/** The body saved to the backend. */
export function formToProject(form) {
  return {
    name: form.name.trim(),
    leadId: form.clientManual ? '' : form.leadId,
    client: form.client.trim(),
    manager: form.manager,
    startDate: form.startDate,
    endDate: form.endDate,
    amount: form.amount === '' ? '' : Number(form.amount),
    progress: clampProgress(form.progress),
    status: form.status,
    milestones: form.milestones.map((m) => ({ ...m, name: (m.name || '').trim() || 'Payment', percent: num(m.percent) })),
  }
}

export function validateProject(form) {
  const errors = {}
  if (!form.name.trim()) errors.name = 'Project name is required.'
  if (!form.client.trim()) errors.client = form.clientManual ? 'Type the client name.' : 'Select a lead or type the client name.'
  if (form.endDate && form.startDate && form.endDate < form.startDate) errors.endDate = 'End date is before the start date.'
  if (form.amount !== '' && !(Number(form.amount) >= 0)) errors.amount = 'Enter the price as a number.'
  if (form.milestones.length && percentTotal(form.milestones) !== 100) {
    errors.milestones = `The payment schedule adds up to ${percentTotal(form.milestones)}%; it must be 100%.`
  }
  return errors
}

export function clampProgress(v) {
  return Math.min(100, Math.max(0, Math.round(Number(v) || 0)))
}

/**
 * Applies one field change, keeping progress and status in step:
 * 100% marks the project Completed, choosing Completed sets 100%, lowering progress below
 * 100% on a completed project moves it back to Active, and reopening one sets 90%.
 */
export function changeProject(prev, key, value) {
  const next = { ...prev, [key]: value }
  if (key === 'progress') {
    const p = clampProgress(value)
    if (p === 100) next.status = 'Completed'
    else if (prev.status === 'Completed') next.status = 'Active'
  }
  if (key === 'status' && value === 'Completed') next.progress = 100
  // Reopening a finished project: 100% would contradict the new status, so step back to 90%.
  if (key === 'status' && value !== 'Completed' && prev.status === 'Completed' && clampProgress(prev.progress) === 100) {
    next.progress = 90
  }
  return next
}

export function inrAmount(v) {
  const n = Number(String(v ?? '').replace(/[^\d.]/g, ''))
  return n > 0 ? `₹${Math.round(n).toLocaleString('en-IN')}` : '—'
}
