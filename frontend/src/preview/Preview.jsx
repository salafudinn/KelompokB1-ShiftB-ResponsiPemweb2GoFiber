import { useMemo, useState } from 'react'
import Layout from '../components/Layout'
import LoginView from '../views/LoginView'
import RegisterView from '../views/RegisterView'
import ProjectsView from '../views/ProjectsView'
import TasksView from '../views/TasksView'
import TaskDetailView from '../views/TaskDetailView'
import NotFoundView from '../views/NotFoundView'
import '../styles.css'

// Pratinjau desain dengan data dummy. Buka: http://localhost:5173/preview.html
const USERS = { manager: { id: 1, name: 'Budi Manager', role: 'manager' }, anggota: { id: 2, name: 'Sari Anggota', role: 'anggota' } }

const PROJECTS = [
  { id: 1, name: 'Website Kampus', description: 'Pembuatan website fakultas' },
  { id: 2, name: 'Aplikasi Absensi', description: 'Absensi berbasis QR' },
  { id: 3, name: 'Riset IoT', description: '' },
]
const MEMBERS = [
  { id: 2, name: 'Sari Anggota', email: 'sari@mail.com' },
  { id: 3, name: 'Dewi Lestari', email: 'dewi@mail.com' },
]
const TASKS = [
  { id: 1, title: 'Rancang skema database', status: 'done', priority: 'high', due_date: '2026-12-02', project: PROJECTS[0], assignee: MEMBERS[0] },
  { id: 2, title: 'Buat halaman login', status: 'in_progress', priority: 'medium', due_date: '2026-12-05', project: PROJECTS[0], assignee: MEMBERS[1] },
  { id: 3, title: 'Susun laporan mingguan', status: 'todo', priority: 'low', due_date: '2026-12-09', project: PROJECTS[1], assignee: null },
]
const COMMENTS = [
  { id: 1, content: 'Skema sudah saya review, aman.', user_id: 1, user: USERS.manager, created_at: '2026-11-28T10:00:00Z' },
  { id: 2, content: 'Siap, lanjut ke endpoint ya.', user_id: 2, user: USERS.anggota, created_at: '2026-11-28T11:30:00Z' },
]

const SCREENS = ['login', 'register', 'projects', 'tasks', 'detail', 'notfound']
const STATES = ['normal', 'loading', 'error', 'kosong']

export default function Preview() {
  const [screen, setScreen] = useState('tasks')
  const [state, setState] = useState('normal')
  const [role, setRole] = useState('manager')
  const [openProject, setOpenProject] = useState(null)
  const [projects, setProjects] = useState(PROJECTS)
  const [task, setTask] = useState(TASKS[1])
  const [comments, setComments] = useState(COMMENTS)
  const user = USERS[role]
  const loading = state === 'loading'
  const error = state === 'error' ? 'Gagal memuat data. Coba lagi.' : ''
  const empty = state === 'kosong'

  const go = (path) => setScreen(path === '/projects' ? 'projects' : path === '/tasks' ? 'tasks' : path.replace('/', ''))
  const meta = useMemo(() => ({ page: 1, limit: 10, total: empty ? 0 : 23 }), [empty])

  let view = null
  if (screen === 'login') view = <LoginView error={error} submitting={loading} onNavigate={go} onSubmit={() => go('/tasks')} />
  else if (screen === 'register') view = <RegisterView error={error} submitting={loading} onNavigate={go} onSubmit={() => go('/login')} />
  else if (screen === 'notfound') view = <NotFoundView onNavigate={go} />
  else {
    const body =
      screen === 'projects' ? (
        <ProjectsView
          projects={empty ? [] : projects}
          onUpdate={(id, f) => setProjects(projects.map((p) => (p.id === id ? { ...p, ...f } : p)))}
          onDelete={(id) => setProjects(projects.filter((p) => p.id !== id))}
          meta={meta}
          loading={loading}
          error={error}
          isManager={role === 'manager'}
          openProjectId={openProject}
          onToggleMembers={(id) => setOpenProject(openProject === id ? null : id)}
          members={MEMBERS}
        />
      ) : screen === 'tasks' ? (
        <TasksView
          tasks={empty ? [] : TASKS}
          meta={meta}
          projects={PROJECTS}
          members={MEMBERS}
          loading={loading}
          error={error}
          isManager={role === 'manager'}
          onOpenTask={() => setScreen('detail')}
        />
      ) : (
        <TaskDetailView
          task={state === 'error' ? null : task}
          comments={empty ? [] : comments}
          user={user}
          isManager={role === 'manager'}
          canChangeStatus
          loading={loading}
          error={error}
          onBack={() => setScreen('tasks')}
          onStatusChange={(s) => setTask({ ...task, status: s })}
          onAddComment={(text) => setComments([...comments, { id: Date.now(), content: text, user_id: user.id, user, created_at: new Date().toISOString() }])}
          onDeleteComment={(id) => setComments(comments.filter((c) => c.id !== id))}
          members={MEMBERS}
          onUpdateTask={(f) => setTask({ ...task, ...f, assignee: MEMBERS.find((m) => String(m.id) === String(f.assignee_id)) ?? null })}
          onDeleteTask={() => setScreen('tasks')}
          onEditComment={(id, text) => setComments(comments.map((c) => (c.id === id ? { ...c, content: text } : c)))}
        />
      )
    view = (
      <Layout user={user} active={screen === 'detail' ? '/tasks' : `/${screen}`} onNavigate={go} onLogout={() => setScreen('login')}>
        {body}
      </Layout>
    )
  }

  return (
    <>
      <div className="preview-bar">
        <strong>Pratinjau</strong>
        <label>Halaman <select value={screen} onChange={(e) => setScreen(e.target.value)}>{SCREENS.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label>Kondisi <select value={state} onChange={(e) => setState(e.target.value)}>{STATES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label>Peran <select value={role} onChange={(e) => setRole(e.target.value)}><option>manager</option><option>anggota</option></select></label>
      </div>
      {view}
      <style>{`.preview-bar{position:fixed;bottom:12px;left:50%;transform:translateX(-50%);z-index:99;display:flex;gap:14px;align-items:center;background:#1b2437;color:#fff;padding:8px 16px;border-radius:999px;font-size:.85rem;box-shadow:0 6px 20px rgba(0,0,0,.25)}.preview-bar select{width:auto;padding:3px 8px;margin-left:4px;border-radius:6px}`}</style>
    </>
  )
}
