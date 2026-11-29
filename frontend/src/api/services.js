import { apiClient } from './client'

/** Normalize paginated list responses from Go Fiber handlers into { items, meta }. */
export function unwrapList(res) {
  const data = res?.data ?? res ?? {}
  return {
    items: Array.isArray(data.items) ? data.items : [],
    meta: {
      page: Number(data.page) || 1,
      limit: Number(data.limit) || 10,
      total: Number(data.total) || 0,
    },
  }
}

export const authApi = {
  login: (email, password) => apiClient.post('/auth/login', { email, password }, { auth: false }),
  register: (payload) => apiClient.post('/auth/register', payload, { auth: false }),
  profile: () => apiClient.get('/auth/profile'),
  logout: () => apiClient.post('/auth/logout'),
}

export const projectApi = {
  list: (params, opts) => apiClient.get('/projects', { ...opts, params }),
  detail: (id) => apiClient.get(`/projects/${id}`),
  create: (payload) => apiClient.post('/projects', payload),
  update: (id, payload) => apiClient.put(`/projects/${id}`, payload),
  remove: (id) => apiClient.del(`/projects/${id}`),
}

export const memberApi = {
  list: (projectId, opts) => apiClient.get(`/projects/${projectId}/members`, opts),
  add: (projectId, userId) => apiClient.post(`/projects/${projectId}/members`, { user_id: Number(userId) }),
  remove: (projectId, userId) => apiClient.del(`/projects/${projectId}/members/${userId}`),
}

export const taskApi = {
  list: (params, opts) => apiClient.get('/tasks', { ...opts, params }),
  detail: (id) => apiClient.get(`/tasks/${id}`),
  create: (payload) =>
    apiClient.post('/tasks', {
      project_id: Number(payload.project_id),
      title: payload.title,
      description: payload.description ?? '',
      status: payload.status || undefined,
      priority: payload.priority || undefined,
      due_date: payload.due_date || '',
      assignee_id: payload.assignee_id ? Number(payload.assignee_id) : null,
    }),
  update: (id, payload) => {
    const body = { ...payload }
    // Backend uses *string for due_date: empty string clears it while null is ignored on unmarshal.
    if ('due_date' in body && body.due_date === null) {
      body.due_date = ''
    }
    if ('assignee_id' in body) {
      body.assignee_id = body.assignee_id ? Number(body.assignee_id) : null
    }
    if ('project_id' in body && body.project_id !== undefined && body.project_id !== null) {
      body.project_id = Number(body.project_id)
    }
    return apiClient.put(`/tasks/${id}`, body)
  },
  updateStatus: (id, status) => apiClient.put(`/tasks/${id}`, { status }),
  remove: (id) => apiClient.del(`/tasks/${id}`),
}

export const commentApi = {
  listByTask: (taskId) => apiClient.get(`/tasks/${taskId}/comments`),
  create: (taskId, content) => apiClient.post(`/tasks/${taskId}/comments`, { content }),
  update: (id, content) => apiClient.put(`/comments/${id}`, { content }),
  remove: (id) => apiClient.del(`/comments/${id}`),
}
