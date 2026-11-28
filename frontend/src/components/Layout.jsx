import { Avatar } from './ui'

// Kerangka halaman terlindungi. Navigasi lewat onNavigate('/projects') agar tidak terikat router.
export default function Layout({ user, active, onNavigate, onLogout, children }) {
  const link = (path, label) => (
    <a
      href={path}
      className={active === path ? 'nav-link active' : 'nav-link'}
      onClick={(e) => {
        e.preventDefault()
        onNavigate?.(path)
      }}
    >
      {label}
    </a>
  )

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <a
            href="/tasks"
            className="brand"
            onClick={(e) => {
              e.preventDefault()
              onNavigate?.('/tasks')
            }}
          >
            <span className="brand-mark">T</span> TaskFlow
          </a>
          <nav className="nav">
            {link('/projects', 'Proyek')}
            {link('/tasks', 'Tugas')}
          </nav>
          <div className="user-chip">
            <Avatar name={user?.name} />
            <div className="user-meta">
              <strong>{user?.name}</strong>
              <small>{user?.role}</small>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={onLogout}>
              Keluar
            </button>
          </div>
        </div>
      </header>
      <main className="page">{children}</main>
    </div>
  )
}
