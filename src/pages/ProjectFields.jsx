// The project form fields, shared by Create Project and the Projects page's Edit drawer.
import {
  MANUAL_CLIENT,
  PAYMENT_PRESETS,
  PROJECT_STATUSES,
  clampProgress,
  inrAmount,
  milestoneAmount,
  newMilestone,
  percentTotal,
  presetMilestones,
} from './projectForm.js'

/**
 * `onChange(key, value)` should apply changeProject from projectForm.js (it keeps progress and
 * status in step). Leads come from LeadsContext; choosing one fills in the client name.
 */
function ProjectFields({ form, onChange, errors = {}, leads, employees, compact = false }) {
  const sortedLeads = [...leads].sort((a, b) => (a.company || '').localeCompare(b.company || ''))
  const grid = compact ? undefined : 'form-grid'
  const full = compact ? 'field' : 'field field--full'

  function chooseClient(value) {
    if (value === MANUAL_CLIENT) {
      onChange('clientManual', true)
      onChange('leadId', '')
      onChange('client', '')
      return
    }
    const lead = leads.find((l) => l.id === value)
    onChange('clientManual', false)
    onChange('leadId', value)
    onChange('client', lead?.company || '')
  }

  const milestones = form.milestones || []
  const anyReceived = milestones.some((m) => m.status === 'received')
  const total = percentTotal(milestones)

  function setMilestone(id, key, value) {
    onChange('milestones', milestones.map((m) => (m.id === id ? { ...m, [key]: value } : m)))
  }

  return (
    <div className={grid}>
      <div className={full}>
        <label>Project Name<span className="required">*</span></label>
        <input value={form.name} onChange={(e) => onChange('name', e.target.value)} placeholder="e.g. Website Revamp" />
        {errors.name && <span className="field__error">{errors.name}</span>}
      </div>

      <div className={full}>
        <label>Client<span className="required">*</span></label>
        <select value={form.clientManual ? MANUAL_CLIENT : form.leadId} onChange={(e) => chooseClient(e.target.value)}>
          <option value="">Select from leads</option>
          {sortedLeads.map((l) => (
            <option key={l.id} value={l.id}>
              {l.company}{l.contactName && l.contactName !== l.company ? ` — ${l.contactName}` : ''}{l.city ? ` (${l.city})` : ''}
            </option>
          ))}
          <option value={MANUAL_CLIENT}>✎ Client not in leads — type the name</option>
        </select>
        {form.clientManual && (
          <input
            className="project-client-manual"
            value={form.client}
            onChange={(e) => onChange('client', e.target.value)}
            placeholder="Client / company name"
            autoFocus
          />
        )}
        {errors.client && <span className="field__error">{errors.client}</span>}
      </div>

      <div className="field">
        <label>Start Date</label>
        <input type="date" value={form.startDate} onChange={(e) => onChange('startDate', e.target.value)} />
      </div>
      <div className="field">
        <label>End Date</label>
        <input type="date" value={form.endDate} onChange={(e) => onChange('endDate', e.target.value)} />
        {errors.endDate && <span className="field__error">{errors.endDate}</span>}
      </div>

      <div className="field">
        <label>Price (₹)</label>
        <input type="number" min="0" step="1" value={form.amount} onChange={(e) => onChange('amount', e.target.value)} placeholder="e.g. 50000" />
        {errors.amount && <span className="field__error">{errors.amount}</span>}
      </div>
      <div className="field">
        <label>Project Manager</label>
        <select value={form.manager} onChange={(e) => onChange('manager', e.target.value)}>
          <option value="">Not set</option>
          {employees.map((emp) => (
            <option key={emp.id} value={emp.name}>{emp.name}{emp.role ? ` — ${emp.role}` : ''}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label>Progress: {clampProgress(form.progress)}%</label>
        <div className="project-progress-input">
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={clampProgress(form.progress)}
            onChange={(e) => onChange('progress', Number(e.target.value))}
            aria-label="Progress"
          />
          <input type="number" min="0" max="100" value={form.progress} onChange={(e) => onChange('progress', e.target.value)} aria-label="Progress percent" />
        </div>
      </div>
      <div className="field">
        <label>Status</label>
        <select value={form.status} onChange={(e) => onChange('status', e.target.value)}>
          {[...new Set([form.status, ...PROJECT_STATUSES])].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className={`${full} project-schedule${compact ? ' project-schedule--compact' : ''}`}>
        <div className="project-schedule__head">
          <label>Payment Schedule</label>
          {!anyReceived && (
            <div className="project-schedule__presets">
              {PAYMENT_PRESETS.map((p) => (
                <button key={p.key} type="button" className="project-schedule__preset" onClick={() => onChange('milestones', presetMilestones(p.key))}>
                  {p.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="project-schedule__rows">
          {milestones.map((m) => {
            const received = m.status === 'received'
            return (
              <div key={m.id} className={`project-schedule__row${received ? ' is-received' : ''}`}>
                <input
                  value={m.name}
                  onChange={(e) => setMilestone(m.id, 'name', e.target.value)}
                  placeholder="e.g. Advance"
                  disabled={received}
                  aria-label="Milestone name"
                />
                <div className="project-schedule__pct">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={m.percent}
                    onChange={(e) => setMilestone(m.id, 'percent', e.target.value)}
                    disabled={received}
                    aria-label="Percent of price"
                  />
                  <span>%</span>
                </div>
                <span className="project-schedule__amount">{inrAmount(milestoneAmount(form.amount, m))}</span>
                <input
                  type="date"
                  value={m.dueDate || ''}
                  onChange={(e) => setMilestone(m.id, 'dueDate', e.target.value)}
                  title="Due date (optional)"
                  aria-label="Due date"
                />
                {received ? (
                  <span className="project-schedule__received" title="Undo it from Payments on the Projects page">✓ Received</span>
                ) : (
                  <button
                    type="button"
                    className="project-schedule__remove"
                    onClick={() => onChange('milestones', milestones.filter((x) => x.id !== m.id))}
                    aria-label="Remove milestone"
                  >
                    ×
                  </button>
                )}
              </div>
            )
          })}
        </div>
        <div className="project-schedule__foot">
          <button type="button" className="data-table__link" onClick={() => onChange('milestones', [...milestones, newMilestone('', Math.max(0, 100 - total))])}>
            + Add milestone
          </button>
          <span className={total === 100 ? 'project-schedule__total is-ok' : 'project-schedule__total'}>Total {total}%</span>
        </div>
        {errors.milestones && <span className="field__error">{errors.milestones}</span>}
        <p className="project-income-hint">
          Each milestone goes into Finance as income only when you mark it <strong>Received</strong> (Projects → Payments).
          Leave the due date empty for “after deployment” style payments — they show as due once the project is Completed.
        </p>
      </div>
    </div>
  )
}

export default ProjectFields
