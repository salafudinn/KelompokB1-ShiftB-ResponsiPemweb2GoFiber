// Label dan kelas tampilan. Nilai status/prioritas harus sama dengan backend (todo, in_progress, done).
export const STATUS_OPTIONS = [
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'Dalam Proses' },
  { value: 'done', label: 'Selesai' },
]

export const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Rendah' },
  { value: 'medium', label: 'Sedang' },
  { value: 'high', label: 'Tinggi' },
]

export const statusLabel = (v) => STATUS_OPTIONS.find((s) => s.value === v)?.label ?? v
export const priorityLabel = (v) => PRIORITY_OPTIONS.find((s) => s.value === v)?.label ?? v

export const initials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || '?'

export const formatDate = (v) => (v ? String(v).slice(0, 10) : '-')
