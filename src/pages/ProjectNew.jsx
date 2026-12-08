import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import PageHeader from '../components/common/PageHeader.jsx'
import Badge from '../components/common/Badge.jsx'
import { statusTone } from '../components/common/statusTone.js'
import { useCrm } from '../hooks/useCrm.js'
import { useLeads } from '../context/LeadsContext.jsx'
import { ArrowLeftIcon, ProjectsIcon, CheckCircleIcon } from '../components/icons/Icons.jsx'
import ProjectFields from './ProjectFields.jsx'
import { changeProject, emptyProject, formToProject, inrAmount, validateProject } from './projectForm.js'
import '../components/common/PageHeader.css'
import '../components/common/Button.css'
import '../components/common/Form.css'
import './LeadNew.css'
import './Projects.css'

function initials(name) {
  const trimmed = name.trim()
  if (!trimmed) return '—'
  return trimmed.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
}

const requiredFields = [
  { key: 'name', label: 'Project name' },
  { key: 'client', label: 'Client' },
]

function ProjectNew() {
  const navigate = useNavigate()
  const { employees, leads } = useLeads()
  const { create: saveProject } = useCrm('projects')
  const [form, setForm] = useState(emptyProject)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [submitError, setSubmitError] = useState('')

  function onChange(key, value) {
    setForm((prev) => changeProject(prev, key, value))
  }

  const completedCount = requiredFields.filter((f) => String(form[f.key]).trim()).length
  const progress = Math.round((completedCount / requiredFields.length) * 100)

  async function handleSubmit(e) {
    e.preventDefault()
    const nextErrors = validateProject(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSaving(true)
    setSubmitError('')
    try {
      await saveProject(formToProject(form))
      navigate('/projects')
    } catch (err) {
      setSubmitError(err.message || 'Could not save the project.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="lead-new-page">
      <Link to="/projects" className="back-link">
        <ArrowLeftIcon /> Back to Projects
      </Link>

      <PageHeader title="Create New Project" subtitle="Client, timeline, price and progress in one place" />

      <div className="lead-new__progress">
        <div className="lead-new__progress-track">
          <div className="lead-new__progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <span className="lead-new__progress-label">
          {completedCount} of {requiredFields.length} required fields completed
        </span>
      </div>

      <div className="lead-new__layout">
        <form id="project-form" className="lead-new__form" onSubmit={handleSubmit} noValidate>
          <div className="form-card">
            <div className="form-section">
              <h3 className="form-section__title">
                <span className="form-section__title-icon"><ProjectsIcon /></span>
                Project Details
              </h3>
              <ProjectFields form={form} onChange={onChange} errors={errors} leads={leads} employees={employees} />
            </div>
          </div>

          {submitError && <p className="field__error">{submitError}</p>}

          <div className="form-actions lead-new__mobile-actions">
            <Link to="/projects" className="btn btn--ghost">Cancel</Link>
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? 'Saving…' : 'Create Project'}
            </button>
          </div>
        </form>

        <aside className="lead-new__side">
          <div className="lead-preview-card">
            <span className="lead-preview-card__label">Live Preview</span>
            <div className="lead-preview-card__avatar">{initials(form.name)}</div>
            <h4 className="lead-preview-card__name">{form.name || 'New Project'}</h4>
            <p className="lead-preview-card__contact">{form.client || 'Client'}</p>

            <div className="lead-preview-card__badges">
              <Badge tone={statusTone(form.status.toLowerCase())}>{form.status}</Badge>
            </div>

            <dl className="lead-preview-card__meta">
              <div>
                <dt>Price</dt>
                <dd>{inrAmount(form.amount)}</dd>
              </div>
              <div>
                <dt>Progress</dt>
                <dd>{form.progress}%</dd>
              </div>
              <div>
                <dt>Timeline</dt>
                <dd>{form.startDate || '—'} → {form.endDate || '—'}</dd>
              </div>
              <div>
                <dt>Manager</dt>
                <dd>{form.manager || '—'}</dd>
              </div>
            </dl>
          </div>

          <div className="lead-checklist-card">
            <h4>Required details</h4>
            <ul>
              {requiredFields.map((f) => {
                const done = Boolean(String(form[f.key]).trim())
                return (
                  <li key={f.key} className={done ? 'is-done' : ''}>
                    <CheckCircleIcon />
                    {f.label}
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="lead-new__side-actions">
            <button form="project-form" type="submit" className="btn btn--primary btn--block" disabled={saving}>
              {saving ? 'Saving…' : 'Create Project'}
            </button>
            <Link to="/projects" className="btn btn--ghost btn--block">Cancel</Link>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default ProjectNew
