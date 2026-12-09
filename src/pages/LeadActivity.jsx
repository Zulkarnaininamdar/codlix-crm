import Badge from '../components/common/Badge.jsx'
import { statusTone } from '../components/common/statusTone.js'
import { pipelineStages } from '../data/pipeline.js'
import { CheckCircleIcon, FlagIcon, PlusIcon, UserIcon, FollowupsIcon } from '../components/icons/Icons.jsx'

const KEY_STAGES = [...pipelineStages.filter((s) => s !== 'New'), 'Lost']

const icons = { created: PlusIcon, status: FlagIcon, assigned: UserIcon, notes: FollowupsIcon, converted: CheckCircleIcon }

/** Server timestamps are UTC ISO datetimes; old leads only have a "YYYY-MM-DD" createdAt. */
function formatWhen(at) {
  if (!at) return '—'
  if (/^\d{4}-\d{2}-\d{2}$/.test(at)) {
    const [y, m, d] = at.split('-').map(Number)
    return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  }
  return new Date(at).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true,
  })
}

/** The full log, oldest first, with a "created" entry made up from createdAt for leads older than the log. */
function buildLog(lead) {
  const log = Array.isArray(lead.activity) ? lead.activity : []
  if (log.some((e) => e.type === 'created')) return log
  return [{ type: 'created', at: lead.createdAt, by: lead.createdBy, legacy: true }, ...log]
}

/** When the lead last reached each stage (a lead can move back and forth, so the latest move wins). */
function stageDates(log) {
  const reached = {}
  for (const e of log) {
    if ((e.type === 'status' || e.type === 'created') && e.to) reached[e.to] = e.at
  }
  return reached
}

function describe(entry, name) {
  switch (entry.type) {
    case 'created':
      return { title: 'Lead created', detail: entry.to && !entry.legacy ? `Status: ${entry.to}` : null }
    case 'status':
      return { title: <>Status changed to <Badge tone={statusTone(entry.to)}>{entry.to}</Badge></>, detail: entry.from ? `From ${entry.from}` : null }
    case 'assigned':
      return { title: `Assigned to ${name(entry.to)}`, detail: entry.from ? `Previously ${name(entry.from)}` : null }
    case 'notes':
      return { title: 'Notes updated', detail: null }
    case 'converted':
      return { title: 'Converted to client', detail: null }
    default:
      return { title: entry.type, detail: null }
  }
}

export default function LeadActivity({ lead, employeeName }) {
  const log = buildLog(lead)
  const reached = stageDates(log)
  const newestFirst = [...log].reverse()
  const hasHistory = Array.isArray(lead.activity) && lead.activity.length > 0

  return (
    <div className="lead-activity">
      <div className="lead-activity__stages">
        {KEY_STAGES.map((stage) => (
          <div key={stage} className={`lead-activity__stage${reached[stage] ? ' is-reached' : ''}`}>
            <span className="lead-activity__stage-name">{stage}</span>
            <span className="lead-activity__stage-when">{reached[stage] ? formatWhen(reached[stage]) : '—'}</span>
          </div>
        ))}
      </div>

      <ul className="lead-activity__list">
        {newestFirst.map((entry, i) => {
          const Icon = icons[entry.type] ?? FlagIcon
          const { title, detail } = describe(entry, employeeName)
          return (
            <li key={`${entry.at}-${i}`} className={`lead-activity__item lead-activity__item--${entry.type}`}>
              <span className="lead-activity__icon"><Icon /></span>
              <div className="lead-activity__body">
                <p className="lead-activity__title">{title}</p>
                <p className="lead-activity__meta">
                  {formatWhen(entry.at)}
                  {entry.by && <> · by {employeeName(entry.by)}</>}
                  {detail && <> · {detail}</>}
                </p>
              </div>
            </li>
          )
        })}
      </ul>

      {!hasHistory && (
        <p className="lead-details__empty">
          Status changes are recorded from now on. Changes made to this lead earlier were not tracked.
        </p>
      )}
    </div>
  )
}
