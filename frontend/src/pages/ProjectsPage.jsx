import { useCallback, useEffect, useState } from 'react'
import ProjectsView from '../views/ProjectsView'
import { memberApi, projectApi, unwrapList } from '../api/services'
import { errorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'

const LIMIT = 10

export default function ProjectsPage() {
  const { isManager } = useAuth()
  const [projects, setProjects] = useState([])
  const [meta, setMeta] = useState({ page: 1, limit: LIMIT, total: 0 })
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [openId, setOpenId] = useState(null)
  const [members, setMembers] = useState([])
  const [membersLoading, setMembersLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = { page, limit: LIMIT }
      if (search) params.search = search
      const res = unwrapList(await projectApi.list(params))
      setProjects(res.items)
      setMeta(res.meta)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [page, search])

  // Tunda 300 ms agar pencarian tidak mengirim permintaan di setiap ketikan.
  useEffect(() => {
    const t = setTimeout(load, 300)
    return () => clearTimeout(t)
  }, [load])

  const loadMembers = async (projectId) => {
    setMembersLoading(true)
    try {
      const res = await memberApi.list(projectId)
      setMembers(res.data ?? [])
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setMembersLoading(false)
    }
  }

  const onToggleMembers = (id) => {
    if (openId === id) {
      setOpenId(null)
      return
    }
    setOpenId(id)
    setMembers([])
    loadMembers(id)
  }

  const run = async (fn) => {
    setError('')
    try {
      await fn()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <ProjectsView
      projects={projects}
      meta={meta}
      loading={loading}
      error={error}
      isManager={isManager}
      search={search}
      onSearch={(text) => {
        setPage(1)
        setSearch(text)
      }}
      onPageChange={setPage}
      onCreate={(form) => run(async () => { await projectApi.create(form); await load() })}
      onDelete={(id) => run(async () => { await projectApi.remove(id); await load() })}
      onUpdate={(id, form) => run(async () => { await projectApi.update(id, form); await load() })}
      openProjectId={openId}
      onToggleMembers={onToggleMembers}
      members={members}
      membersLoading={membersLoading}
      onAddMember={(pid, uid) => run(async () => { await memberApi.add(pid, uid); await loadMembers(pid) })}
      onRemoveMember={(pid, uid) => run(async () => { await memberApi.remove(pid, uid); await loadMembers(pid) })}
    />
  )
}
