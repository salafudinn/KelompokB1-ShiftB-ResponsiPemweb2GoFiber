import { useState } from 'react'
import { Avatar, Empty, ErrorBox, Field, Loading, Pagination, StatusBadge } from '../components/ui'
import { PRIORITY_OPTIONS, STATUS_OPTIONS, formatDate, priorityLabel } from '../components/labels'

const emptyForm = { title: '', description: '', project_id: '', assignee_id: '', priority: 'medium', due_date: '' }

// Props:
//  tasks [{id,title,status,priority,due_date,project:{name},assignee:{name}}], meta {page,limit,total}
//  filters {search,status,project_id}, projects [{id,name}], members [{id,name}] (anggota proyek di form)
//  loading, error, isManager
//  onFilterChange(key, value), onPageChange(page), onProjectSelect(projectId), onCreate(form), onOpenTask(id)
export default function TasksView({
  tasks = [],
  meta = { page: 1, limit: 10, total: 0 },
  filters = { search: '', status: '', project_id: '' },
  projects = [],
  members = [],
  loading,
  error,
  isManager,
  onFilterChange,
  onPageChange,
  onProjectSelect,
  onCreate,
  onOpenTask,
}) {
  const [form, setForm] = useState(emptyForm)

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Tugas</h1>
          <p className="muted">Cari dan saring tugas berdasarkan status atau proyek.</p>
        </div>
      </div>

      <ErrorBox message={error} />

      <div className="toolbar">
        <input
          type="search"
          placeholder="Cari judul tugas..."
          value={filters.search}
          onChange={(e) => onFilterChange?.('search', e.target.value)}
        />
        <select value={filters.status} onChange={(e) => onFilterChange?.('status', e.target.value)}>
          <option value="">Semua status</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <select value={filters.project_id} onChange={(e) => onFilterChange?.('project_id', e.target.value)}>
          <option value="">Semua proyek</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {isManager && (
        <form
          className="card form-card"
          onSubmit={(e) => {
            e.preventDefault()
            onCreate?.(form)
            setForm(emptyForm)
          }}
        >
          <h2>Tugas baru</h2>
          <div className="form-grid">
            <Field label="Judul">
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </Field>
            <Field label="Proyek">
              <select
                value={form.project_id}
                onChange={(e) => {
                  setForm({ ...form, project_id: e.target.value, assignee_id: '' })
                  onProjectSelect?.(e.target.value)
                }}
                required
              >
                <option value="">Pilih proyek</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Penanggung jawab" hint="Dipilih dari anggota proyek">
              <select value={form.assignee_id} onChange={(e) => setForm({ ...form, assignee_id: e.target.value })}>
                <option value="">Belum ditugaskan</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Prioritas">
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Tenggat">
              <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
            </Field>
            <Field label="Deskripsi">
              <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
          </div>
          <button className="btn btn-primary" type="submit">
            Simpan tugas
          </button>
        </form>
      )}

      {loading ? (
        <Loading />
      ) : tasks.length === 0 ? (
        <Empty title="Tidak ada tugas yang cocok" hint="Ubah kata kunci atau filter untuk melihat tugas lain." />
      ) : (
        <>
          <ul className="task-list">
            {tasks.map((t) => (
              <li key={t.id} className="card task-row" onClick={() => onOpenTask?.(t.id)} role="button" tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && onOpenTask?.(t.id)}>
                <div className="task-main">
                  <strong>{t.title}</strong>
                  <small className="muted">{t.project?.name ?? '-'}</small>
                </div>
                <div className="task-meta">
                  <span className={`prio prio-${t.priority}`}>{priorityLabel(t.priority)}</span>
                  <span className="muted">Tenggat {formatDate(t.due_date)}</span>
                  <span className="assignee">
                    {t.assignee?.name ? <Avatar name={t.assignee.name} /> : null}
                    {t.assignee?.name ?? 'Belum ditugaskan'}
                  </span>
                  <StatusBadge status={t.status} />
                </div>
              </li>
            ))}
          </ul>
          <Pagination {...meta} onChange={onPageChange} />
        </>
      )}
    </section>
  )
}
