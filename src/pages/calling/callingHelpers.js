export const OUTCOMES = ['Interested', 'Not Interested', 'No Answer', 'Busy', 'Call Back Later', 'Meeting Scheduled', 'Converted']

export const CATEGORY_TONE_BY_OUTCOME = {
  Converted: 'dark',
  Interested: 'strong',
  'Meeting Scheduled': 'medium',
  'Call Back Later': 'soft',
  'Not Interested': 'outline',
  'No Answer': 'neutral',
  Busy: 'neutral',
}

export function fmtDateTime(value) {
  return value ? new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—'
}

export function fmtDate(value) {
  return value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
}

export function telHref(phone) {
  return `tel:${String(phone || '').replace(/[^0-9+]/g, '')}`
}
