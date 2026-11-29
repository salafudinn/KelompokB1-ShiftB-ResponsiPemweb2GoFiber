const TOKEN_KEY = 'taskflow_token'

let unauthorizedHandler = null

/** Resolve API base URL, falling back to Vite's /api proxy when VITE_API_URL is unset. */
export function resolveApiBase(envBase = import.meta.env?.VITE_API_URL) {
  const cleaned = String(envBase ?? '').trim().replace(/\/+$/, '')
  if (!cleaned) return '/api'
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`
}

export function getToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_KEY, token)
    } else {
      window.localStorage.removeItem(TOKEN_KEY)
    }
  } catch {
    // Ignore storage unavailability (e.g. restricted browser contexts).
  }
}

export function clearToken() {
  setToken(null)
}

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = typeof fn === 'function' ? fn : null
}

export class ApiError extends Error {
  constructor(message, { status = 0, errors = null, data = null } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
    this.data = data
  }
}

function buildUrl(path, params) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const base = resolveApiBase()
  const url = `${base}${normalizedPath}`

  if (!params || typeof params !== 'object') return url

  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value))
    }
  }
  const qs = search.toString()
  return qs ? `${url}?${qs}` : url
}

function defaultStatusMessage(status) {
  if (status === 401) return 'Sesi berakhir. Silakan masuk kembali.'
  if (status === 403) return 'Akses ditolak.'
  if (status === 404) return 'Data tidak ditemukan.'
  if (status >= 500) return 'Terjadi kesalahan pada server.'
  return 'Permintaan gagal diproses.'
}

export async function request(path, { method = 'GET', params, body, auth = true, signal, headers: extraHeaders } = {}) {
  const headers = {
    Accept: 'application/json',
    ...extraHeaders,
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (auth) {
    const token = getToken()
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
  }

  const res = await fetch(buildUrl(path, params), {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  })

  const payload = await res.json().catch(() => null)

  if (!res.ok || payload?.success === false) {
    if (res.status === 401 && auth) {
      clearToken()
      unauthorizedHandler?.()
    }
    throw new ApiError(payload?.message || defaultStatusMessage(res.status), {
      status: res.status,
      errors: payload?.errors ?? null,
      data: payload,
    })
  }

  return payload
}

export const apiClient = {
  get: (path, opts) => request(path, { ...opts, method: 'GET' }),
  post: (path, body, opts) => request(path, { ...opts, method: 'POST', body }),
  put: (path, body, opts) => request(path, { ...opts, method: 'PUT', body }),
  del: (path, opts) => request(path, { ...opts, method: 'DELETE' }),
}

/** Extract a human-readable error message from API, validation, or network errors. */
export function errorMessage(err) {
  if (!err) return ''
  if (typeof err === 'string') return err

  if (err.errors && typeof err.errors === 'object') {
    const details = [...new Set(Object.values(err.errors).filter((v) => typeof v === 'string' && v.trim()))]
    if (details.length > 0) {
      return details.join(', ')
    }
  }

  if (err instanceof TypeError || err.message === 'Failed to fetch') {
    return 'Tidak dapat terhubung ke server. Periksa koneksi atau status API.'
  }

  return err.message || 'Terjadi kesalahan. Coba lagi.'
}
