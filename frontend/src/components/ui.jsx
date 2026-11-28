import { initials, statusLabel } from './labels'

export function Loading({ text = 'Memuat data...' }) {
  return (
    <div className="state state-loading" role="status">
      <span className="spinner" aria-hidden="true" />
      {text}
    </div>
  )
}

export function ErrorBox({ message }) {
  if (!message) return null
  return (
    <div className="state state-error" role="alert">
      {message}
    </div>
  )
}

export function Empty({ title = 'Belum ada data', hint }) {
  return (
    <div className="state state-empty">
      <strong>{title}</strong>
      {hint && <span>{hint}</span>}
    </div>
  )
}

export function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{statusLabel(status)}</span>
}

export function Avatar({ name }) {
  return (
    <span className="avatar" title={name}>
      {initials(name)}
    </span>
  )
}

export function Pagination({ page = 1, limit = 10, total = 0, onChange }) {
  const pages = Math.max(1, Math.ceil(total / (limit || 1)))
  return (
    <nav className="pagination" aria-label="Halaman">
      <button className="btn btn-ghost" disabled={page <= 1} onClick={() => onChange?.(page - 1)}>
        &larr; Sebelumnya
      </button>
      <span>
        Halaman {page} dari {pages} · {total} data
      </span>
      <button className="btn btn-ghost" disabled={page >= pages} onClick={() => onChange?.(page + 1)}>
        Berikutnya &rarr;
      </button>
    </nav>
  )
}

export function Field({ label, children, hint }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <small className="field-hint">{hint}</small>}
    </label>
  )
}
