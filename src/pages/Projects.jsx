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
import { SearchIcon, ProjectsIcon, TrendUpIcon, CheckCircleIcon, FlagIcon, PlusIcon } from '../components/icons/Icons.jsx'

const PROJECT_STATUSES = ['Planning', 'Active', 'On Hold', 'Completed', 'Cancelled']
const emptyEdit = { name: '', client: '', manager: '', startDate: '', endDate: '', progress: 0, amount: '', status: 'Active' }
import '../components/common/PageHeader.css'
import '../components/common/DataTable.css'
import './Projects.css'

function Projects() {
  const { items: projects, update: updateProject, remove: removeProject } = useCrm('projects')
  const { items: companies } = useCrm('companies')
  const { employees } = useLeads()
  const { user } = useAuth()
  const isManager = user?.role === 'sales-manager'
  const confirm = useConfirm()
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null)
  const [editForm, setEditForm] = useState(emptyEdit)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function openEdit(p) {
    setEditing(p)
    setEditForm({
      name: p.name ?? '',
      client: p.client ?? '',
      manager: p.manager ?? '',
      startDate: p.startDate ?? '',
      endDate: p.endDate ?? '',
      progress: p.progress ?? 0,
      amount: p.amount ?? '',
      status: p.status ?? 'Active',
    })
    setError('')
  }

  function setEdit(key, value) {
    setEditForm((prev) => ({ ...prev, [key]: value }))
    setError('')
  }

  async function saveEdit(e) {
    e.preventDefault()
    if (!editForm.name.trim()) return setError('Project name is required.')
    if (!editForm.client) return setError('Select a client company.')
    if (!editForm.manager) return setError('Select a project manager.')
    setSaving(true)
    try {
      await updateProject(editing.id, {
        ...editForm,
        name: editForm.name.trim(),
        progress: Math.min(100, Math.max(0, Number(editForm.progress) || 0)),
      })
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
    return { total: projects.length, active, completed, avgProgress }
  }, [projects])

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return projects
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.client.toLowerCase().includes(q) ||
        p.manager.toLowerCase().includes(q)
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
                  <td className="data-table__muted">{p.endDate}</td>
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
          <div className="field">
            <label>Project Name</label>
            <input value={editForm.name} onChange={(e) => setEdit('name', e.target.value)} />
          </div>
          <div className="field">
            <label>Client Company</label>
            <select value={editForm.client} onChange={(e) => setEdit('client', e.target.value)}>
              <option value="">Select company</option>
              {companies.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Project Manager</label>
            <select value={editForm.manager} onChange={(e) => setEdit('manager', e.target.value)}>
              <option value="">Select manager</option>
              {employees.map((emp) => <option key={emp.id} value={emp.name}>{emp.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Status</label>
            <select value={editForm.status} onChange={(e) => setEdit('status', e.target.value)}>
              {[...new Set([editForm.status, ...PROJECT_STATUSES])].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Start Date</label>
            <input type="date" value={editForm.startDate} onChange={(e) => setEdit('startDate', e.target.value)} />
          </div>
          <div className="field">
            <label>End Date</label>
            <input type="date" value={editForm.endDate} onChange={(e) => setEdit('endDate', e.target.value)} />
          </div>
          <div className="field">
            <label>Progress %</label>
            <input type="number" min="0" max="100" value={editForm.progress} onChange={(e) => setEdit('progress', e.target.value)} />
          </div>
          <div className="field">
            <label>Project Amount</label>
            <input value={editForm.amount} onChange={(e) => setEdit('amount', e.target.value)} placeholder="e.g. ₹5.2L" />
          </div>
          {error && <p className="field__error">{error}</p>}
        </form>
      </Drawer>
    </div>
  )
}

export default Projects
