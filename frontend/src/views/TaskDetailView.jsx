import { useState } from 'react'
import { Avatar, Empty, ErrorBox, Loading, StatusBadge } from '../components/ui'
import { STATUS_OPTIONS, formatDate, priorityLabel } from '../components/labels'

// Props:
//  task {id,title,description,status,priority,due_date,project:{name},assignee:{name}}
//  comments [{id,content,user_id,user:{name},created_at}], user {id}, isManager, canChangeStatus
//  loading, error, onBack(), onStatusChange(status), onAddComment(text), onDeleteComment(id)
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
}) {
  const [text, setText] = useState('')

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
                <p>{c.content}</p>
              </div>
              {(c.user_id === user?.id || isManager) && (
                <button className="btn btn-ghost btn-sm" onClick={() => onDeleteComment?.(c.id)}>
                  Hapus
                </button>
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
