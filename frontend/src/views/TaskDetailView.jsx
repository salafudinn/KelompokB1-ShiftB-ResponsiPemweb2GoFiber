import { useState } from 'react'
import { Avatar, Empty, ErrorBox, Field, Loading, StatusBadge } from '../components/ui'
import { PRIORITY_OPTIONS, STATUS_OPTIONS, formatDate, priorityLabel } from '../components/labels'

// Props:
//  task {id,title,description,status,priority,due_date,project:{name},assignee:{name}}
//  comments [{id,content,user_id,user:{name},created_at}], user {id}, isManager, canChangeStatus
//  loading, error, onBack(), onStatusChange(status), onAddComment(text), onDeleteComment(id)
//  members [{id,name}] (anggota proyek untuk pilihan penanggung jawab)
//  onUpdateTask({title,description,priority,due_date,assignee_id}), onDeleteTask()  (hanya manager)
//  onEditComment(id, text)  (hanya pemilik komentar)
export default function TaskDetailView({
  task,
  comments = [],
  user,
  isManager,
  canChangeStatus,
  loading,
  error,
  onBack,
  onStatusChange,
  onAddComment,
  onDeleteComment,
  members = [],
  onUpdateTask,
  onDeleteTask,
  onEditComment,
}) {
  const [text, setText] = useState('')
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({})
  const [editingCommentId, setEditingCommentId] = useState(null)
  const [commentDraft, setCommentDraft] = useState('')

  if (loading) return <Loading />
  if (!task) return <ErrorBox message={error || 'Tugas tidak ditemukan'} />

  return (
    <section>
      <button className="btn btn-ghost btn-sm" onClick={onBack}>
        &larr; Kembali ke daftar
      </button>

      <ErrorBox message={error} />

      <article className="card detail">
        <div className="detail-head">
          <h1>{task.title}</h1>
          <StatusBadge status={task.status} />
        </div>
        {isManager && !editing && (
          <div className="card-actions">
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setForm({
                  title: task.title,
                  description: task.description ?? '',
                  priority: task.priority,
                  due_date: formatDate(task.due_date) === '-' ? '' : formatDate(task.due_date),
                  assignee_id: task.assignee_id ?? '',
                })
                setEditing(true)
              }}
            >
              Ubah tugas
            </button>
            <button className="btn btn-danger btn-sm" onClick={() => window.confirm('Hapus tugas ini?') && onDeleteTask?.()}>
              Hapus tugas
            </button>
          </div>
        )}
        {editing && (
          <form
            className="edit-form"
            onSubmit={(e) => {
              e.preventDefault()
              onUpdateTask?.(form)
              setEditing(false)
            }}
          >
            <div className="form-grid">
              <Field label="Judul">
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </Field>
              <Field label="Penanggung jawab">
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
            <div className="card-actions">
              <button className="btn btn-primary btn-sm" type="submit">
                Simpan perubahan
              </button>
              <button className="btn btn-ghost btn-sm" type="button" onClick={() => setEditing(false)}>
                Batal
              </button>
            </div>
          </form>
        )}
        <p>{task.description || <span className="muted">Tanpa deskripsi.</span>}</p>
        <dl className="detail-grid">
          <div>
            <dt>Proyek</dt>
            <dd>{task.project?.name ?? '-'}</dd>
          </div>
          <div>
            <dt>Penanggung jawab</dt>
            <dd>{task.assignee?.name ?? '-'}</dd>
          </div>
          <div>
            <dt>Prioritas</dt>
            <dd>{priorityLabel(task.priority)}</dd>
          </div>
          <div>
            <dt>Tenggat</dt>
            <dd>{formatDate(task.due_date)}</dd>
          </div>
        </dl>

        {canChangeStatus && (
          <div className="status-change">
            <label htmlFor="status">Ubah status</label>
            <select id="status" value={task.status} onChange={(e) => onStatusChange?.(e.target.value)}>
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </article>

      <h2 className="section-title">Komentar ({comments.length})</h2>
      {comments.length === 0 ? (
        <Empty title="Belum ada komentar" hint="Mulai diskusi dengan menulis komentar pertama." />
      ) : (
        <ul className="comment-list">
          {comments.map((c) => (
            <li key={c.id} className="card comment">
              <Avatar name={c.user?.name} />
              <div className="comment-body">
                <div className="comment-head">
                  <strong>{c.user?.name ?? 'Pengguna'}</strong>
                  <small className="muted">{formatDate(c.created_at)}</small>
                </div>
                {editingCommentId === c.id ? (
                  <form
                    className="edit-form"
                    onSubmit={(e) => {
                      e.preventDefault()
                      onEditComment?.(c.id, commentDraft)
                      setEditingCommentId(null)
                    }}
                  >
                    <textarea maxLength={500} value={commentDraft} onChange={(e) => setCommentDraft(e.target.value)} required />
                    <div className="card-actions">
                      <button className="btn btn-primary btn-sm" type="submit">
                        Simpan
                      </button>
                      <button className="btn btn-ghost btn-sm" type="button" onClick={() => setEditingCommentId(null)}>
                        Batal
                      </button>
                    </div>
                  </form>
                ) : (
                  <p>{c.content}</p>
                )}
              </div>
              {editingCommentId !== c.id && (
                <div className="card-actions">
                  {c.user_id === user?.id && (
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setEditingCommentId(c.id)
                        setCommentDraft(c.content)
                      }}
                    >
                      Ubah
                    </button>
                  )}
                  {(c.user_id === user?.id || isManager) && (
                    <button className="btn btn-ghost btn-sm" onClick={() => onDeleteComment?.(c.id)}>
                      Hapus
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <form
        className="card comment-form"
        onSubmit={(e) => {
          e.preventDefault()
          onAddComment?.(text)
          setText('')
        }}
      >
        <textarea
          placeholder="Tulis komentar (maks. 500 karakter)"
          maxLength={500}
          value={text}
          onChange={(e) => setText(e.target.value)}
          required
        />
        <div className="comment-form-foot">
          <small className="muted">{text.length}/500</small>
          <button className="btn btn-primary" type="submit">
            Kirim komentar
          </button>
        </div>
      </form>
    </section>
  )
}
