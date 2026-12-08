import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/common/PageHeader.jsx'
import Badge from '../components/common/Badge.jsx'
import KpiCard from '../components/dashboard/KpiCard.jsx'
import { statusTone } from '../components/common/statusTone.js'
import { useCrm } from '../hooks/useCrm.js'
import { useLeads } from '../context/LeadsContext.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { useConfirm } from '../components/common/ConfirmProvider.jsx'
import Drawer from '../components/common/Drawer.jsx'
import { SearchIcon, ProjectsIcon, TrendUpIcon, CheckCircleIcon, FlagIcon, PlusIcon, BudgetIcon } from '../components/icons/Icons.jsx'
import ProjectFields from './ProjectFields.jsx'
import { changeProject, emptyProject, formToProject, inrAmount, projectToForm, validateProject } from './projectForm.js'

import '../components/common/PageHeader.css'
import '../components/common/DataTable.css'
import '../components/common/Form.css'
import './Projects.css'

function Projects() {
  const { items: projects, update: updateProject, remove: removeProject } = useCrm('projects')
  const { employees, leads } = useLeads()
  const { user } = useAuth()
  const isManager = user?.role === 'sales-manager'
  const confirm = useConfirm()
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null)
  const [editForm, setEditForm] = useState(emptyProject)
  const [editErrors, setEditErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function openEdit(p) {
    setEditing(p)
    setEditForm(projectToForm(p, leads))
    setEditErrors({})
    setError('')
  }

  function setEdit(key, value) {
    setEditForm((prev) => changeProject(prev, key, value))
    setError('')
  }

  async function saveEdit(e) {
    e.preventDefault()
    const errs = validateProject(editForm)
    setEditErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      await updateProject(editing.id, formToProject(editForm))
      setEditing(null)
    } catch (err) {
      setError(err.message || 'Could not save the project.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteProject(p) {
    if (!(await confirm({
      title: `Delete ${p.name}?`,
      message: 'The project and its tasks will be removed. This cannot be undone.',
      confirmLabel: 'Delete',
      tone: 'danger',
    }))) return
    try {
      await removeProject(p.id)
    } catch (err) {
      setError(err.message || 'Could not delete the project.')
    }
  }

  const stats = useMemo(() => {
    const active = projects.filter((p) => p.status === 'Active').length
    const completed = projects.filter((p) => p.status === 'Completed').length
    const avgProgress = projects.length
      ? Math.round(projects.reduce((sum, p) => sum + (p.progress ?? 0), 0) / projects.length)
      : 0
    const completedValue = projects
      .filter((p) => p.status === 'Completed')
      .reduce((sum, p) => sum + (Number(String(p.amount ?? '').replace(/[^\d.]/g, '')) || 0), 0)
    return { total: projects.length, active, completed, avgProgress, completedValue }
  }, [projects])

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return projects
    return projects.filter(
      (p) =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.client || '').toLowerCase().includes(q) ||
        (p.manager || '').toLowerCase().includes(q)
    )
  }, [projects, search])

  return (
    <div className="projects-page">
      <PageHeader title="Projects" subtitle="Track delivery progress across every active engagement">
        <Link to="/projects/new" className="btn btn--primary">
          <PlusIcon /> Create New Project
        </Link>
      </PageHeader>

      <div className="projects-stats">
        <KpiCard label="Total Projects" value={stats.total} icon={ProjectsIcon} accent="#2a78d6" />
        <KpiCard label="Active" value={stats.active} icon={FlagIcon} accent="#eda100" />
        <KpiCard label="Completed" value={stats.completed} icon={CheckCircleIcon} accent="#1baf7a" />
        <KpiCard label="Avg. Progress" value={`${stats.avgProgress}%`} icon={TrendUpIcon} accent="#eb6834" />
        <KpiCard label="Completed Value" value={inrAmount(stats.completedValue)} icon={BudgetIcon} accent="#6448f4" />
      </div>

      <div className="data-table-wrap">
        <div className="data-table-wrap__toolbar">
          <div className="data-table-wrap__toolbar-title">
            <h3>All Projects</h3>
            <span>{filteredProjects.length} of {projects.length}</span>
          </div>
          <div className="projects-search">
            <SearchIcon className="projects-search__icon" />
            <input
              type="text"
              placeholder="Search by project, client or manager..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="data-table-wrap__scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Client</th>
                <th>Manager</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th className="is-num">Price</th>
                <th>Progress</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProjects.map((p) => (
                <tr key={p.id}>
                  <td><Link to={`/projects/${p.id}`} className="data-table__link">{p.name}</Link></td>
                  <td className="data-table__muted">{p.client}</td>
                  <td className="data-table__muted">{p.manager}</td>
                  <td className="data-table__muted">{p.startDate}</td>
                  <td className="data-table__muted">{p.endDate || '—'}</td>
                  <td className="is-num data-table__strong">
                    {inrAmount(p.amount)}
                    {p.incomeTransactionId && <span className="projects-income-tag" title="Added to Finance as income">✓ in Finance</span>}
                  </td>
                  <td>
                    <div className="progress-cell">
                      <div className="progress-cell__bar"><div style={{ width: `${p.progress}%` }} /></div>
                      <span>{p.progress}%</span>
                    </div>
                  </td>
                  <td><Badge tone={statusTone(p.status)}>{p.status}</Badge></td>
                  <td>
                    {isManager && (
                      <div className="projects-row-actions">
                        <button type="button" className="data-table__link" onClick={() => openEdit(p)}>Edit</button>
                        <button type="button" className="data-table__link projects-row-actions__delete" onClick={() => deleteProject(p)}>
                          Delete
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {error && !editing && <p className="field__error projects-error">{error}</p>}
          {filteredProjects.length === 0 && (
            <div className="data-table__empty">No projects match your search.</div>
          )}
        </div>
      </div>

      <Drawer
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing ? `Edit ${editing.name}` : 'Edit project'}
        footer={
          <>
            <button className="btn btn--ghost btn--block" onClick={() => setEditing(null)} disabled={saving}>Cancel</button>
            <button type="submit" form="edit-project-form" className="btn btn--primary btn--block" disabled={saving}>
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </>
        }
      >
        <form id="edit-project-form" onSubmit={saveEdit} noValidate>
          <ProjectFields form={editForm} onChange={setEdit} errors={editErrors} leads={leads} employees={employees} compact />
          {error && <p className="field__error">{error}</p>}
        </form>
      </Drawer>
    </div>
  )
}

export default Projects
