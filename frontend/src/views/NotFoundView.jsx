// Props: onNavigate(path)
export default function NotFoundView({ onNavigate }) {
  return (
    <div className="notfound">
      <h1>404</h1>
      <p className="muted">Halaman yang kamu cari tidak ditemukan.</p>
      <button className="btn btn-primary" onClick={() => onNavigate?.('/tasks')}>
        Kembali ke beranda
      </button>
    </div>
  )
}
