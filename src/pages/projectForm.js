// Project form state and rules, shared by Create Project and the Projects page's Edit drawer.

export const PROJECT_STATUSES = ['Planning', 'Active', 'On Hold', 'Completed', 'Cancelled']

export const MANUAL_CLIENT = '__manual__'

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
  }
}

export function validateProject(form) {
  const errors = {}
  if (!form.name.trim()) errors.name = 'Project name is required.'
  if (!form.client.trim()) errors.client = form.clientManual ? 'Type the client name.' : 'Select a lead or type the client name.'
  if (form.endDate && form.startDate && form.endDate < form.startDate) errors.endDate = 'End date is before the start date.'
  if (form.amount !== '' && !(Number(form.amount) >= 0)) errors.amount = 'Enter the price as a number.'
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
