// The project form fields, shared by Create Project and the Projects page's Edit drawer.
import { MANUAL_CLIENT, PROJECT_STATUSES, clampProgress, inrAmount } from './projectForm.js'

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

      <p className={`project-income-hint${form.status === 'Completed' ? ' is-on' : ''}${compact ? '' : ' field--full'}`}>
        {form.status === 'Completed'
          ? Number(form.amount) > 0
            ? `✓ Completed — ${inrAmount(form.amount)} is added to Finance as income when you save.`
            : 'Completed — add a price to record it in Finance as income.'
          : 'When the project is marked Completed (or reaches 100%), its price is added to Finance as income automatically.'}
      </p>
    </div>
  )
}

export default ProjectFields
