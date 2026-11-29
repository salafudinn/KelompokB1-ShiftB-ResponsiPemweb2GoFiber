import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { memberApi, projectApi, taskApi, unwrapList } from '../api/services'
import { useAuth } from '../context/AuthContext'
import TasksView from '../views/TasksView'

const LIMIT = 10

export default function TasksPage() {
  const { isManager } = useAuth()
  const navigate = useNavigate()
  const [tasks, setTasks] = useState([])
  const [meta, setMeta] = useState({ page: 1, limit: LIMIT, total: 0 })
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState({ search: '', status: '', project_id: '' })
  const [projects, setProjects] = useState([])
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const memberReqRef = useRef(0)

  useEffect(() => {
    const controller = new AbortController()
    projectApi
      .list({ page: 1, limit: 100 }, { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) {
          setProjects(unwrapList(res).items)
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setProjects([])
        }
      })
    return () => controller.abort()
  }, [])

  const load = useCallback(
    async (signal) => {
      setLoading(true)
      setError('')
      try {
        const params = { page, limit: LIMIT }
        if (filters.search) params.search = filters.search
        if (filters.status) params.status = filters.status
        if (filters.project_id) params.project_id = filters.project_id

        const res = unwrapList(await taskApi.list(params, { signal }))
        if (signal?.aborted) return
        setTasks(res.items)
        setMeta(res.meta)
      } catch (err) {
        if (err?.name === 'AbortError' || signal?.aborted) return
        setError(errorMessage(err))
      } finally {
        if (!signal?.aborted) setLoading(false)
      }
    },
    [page, filters.search, filters.status, filters.project_id],
  )

  useEffect(() => {
    const controller = new AbortController()
    const delay = filters.search ? 300 : 0
    const timer = setTimeout(() => {
      load(controller.signal)
    }, delay)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [load, filters.search])

  const handleFilterChange = (key, value) => {
    setPage(1)
    setFilters((prev) => ({ ...prev, [key]: value }))
  }

  const handleProjectSelect = async (projectId) => {
    const reqId = ++memberReqRef.current
    if (!projectId) {
      setMembers([])
      return
    }
    try {
      const res = await memberApi.list(projectId)
      if (reqId === memberReqRef.current) {
        setMembers(res?.data ?? [])
      }
    } catch (err) {
      if (reqId === memberReqRef.current) {
        setMembers([])
        setError(errorMessage(err))
      }
    }
  }

  const handleCreate = async (form) => {
    setError('')
    try {
      await taskApi.create(form)
      setMembers([])
      await load()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <TasksView
      tasks={tasks}
      meta={meta}
      filters={filters}
      projects={projects}
      members={members}
      loading={loading}
      error={error}
      isManager={isManager}
      onFilterChange={handleFilterChange}
      onPageChange={setPage}
      onProjectSelect={handleProjectSelect}
      onCreate={handleCreate}
      onOpenTask={(id) => navigate(`/tasks/${id}`)}
    />
  )
}
