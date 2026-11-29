import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import TaskDetailView from '../views/TaskDetailView'
import { commentApi, memberApi, taskApi } from '../api/services'
import { errorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function TaskDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, isManager } = useAuth()
  const [task, setTask] = useState(null)
  const [comments, setComments] = useState([])
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    // Tugas dan komentar dimuat terpisah: kegagalan komentar tidak menutup halaman tugas.
    const [t, c] = await Promise.allSettled([taskApi.detail(id), commentApi.listByTask(id)])
    if (t.status === 'fulfilled') {
      setTask(t.value.data)
    } else {
      setTask(null)
      setError(errorMessage(t.reason))
    }
    if (c.status === 'fulfilled') {
      setComments(c.value.data ?? [])
    } else if (t.status === 'fulfilled') {
      setError(errorMessage(c.reason))
    }
    setLoading(false)
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  // Anggota proyek untuk pilihan penanggung jawab pada formulir ubah tugas.
  const projectId = task?.project_id
  useEffect(() => {
    if (!projectId) return
    memberApi
      .list(projectId)
      .then((r) => setMembers(r.data ?? []))
      .catch(() => setMembers([]))
  }, [projectId])

  const run = async (fn) => {
    setError('')
    try {
      await fn()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  const canChangeStatus = Boolean(task) && (isManager || task.assignee_id === user?.id)

  return (
    <TaskDetailView
      task={task}
      comments={comments}
      user={user}
      isManager={isManager}
      canChangeStatus={canChangeStatus}
      loading={loading}
      error={error}
      onBack={() => navigate('/tasks')}
      onStatusChange={(status) =>
        run(async () => {
          const res = await taskApi.updateStatus(id, status)
          setTask({ ...task, status, ...(res.data && typeof res.data === 'object' ? res.data : {}) })
        })
      }
      members={members}
      onUpdateTask={(form) =>
        run(async () => {
          await taskApi.update(id, {
            title: form.title,
            description: form.description,
            priority: form.priority,
            due_date: form.due_date || null,
            assignee_id: form.assignee_id ? Number(form.assignee_id) : null,
            project_id: task.project_id,
            status: task.status,
          })
          await load()
        })
      }
      onDeleteTask={() =>
        run(async () => {
          await taskApi.remove(id)
          navigate('/tasks')
        })
      }
      onEditComment={(cid, text) =>
        run(async () => {
          const res = await commentApi.update(cid, text)
          setComments((prev) => prev.map((c) => (c.id === cid ? { ...c, ...res.data } : c)))
        })
      }
      onAddComment={(text) =>
        run(async () => {
          const res = await commentApi.create(id, text)
          setComments((prev) => [...prev, res.data])
        })
      }
      onDeleteComment={(cid) =>
        run(async () => {
          await commentApi.remove(cid)
          setComments((prev) => prev.filter((c) => c.id !== cid))
        })
      }
    />
  )
}
