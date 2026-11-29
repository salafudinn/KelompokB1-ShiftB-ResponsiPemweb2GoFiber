import { describe, expect, it, vi, beforeEach } from 'vitest'
import {
  clearToken,
  errorMessage,
  getToken,
  request,
  resolveApiBase,
  setToken,
  setUnauthorizedHandler,
} from '../api/client'
import { taskApi, unwrapList } from '../api/services'

describe('API client & services', () => {
  beforeEach(() => {
    window.localStorage.clear()
    setUnauthorizedHandler(null)
    vi.restoreAllMocks()
  })

  it('menentukan base URL API dengan benar', () => {
    expect(resolveApiBase('')).toBe('/api')
    expect(resolveApiBase('http://localhost:3000')).toBe('http://localhost:3000/api')
    expect(resolveApiBase('http://localhost:3000/api/')).toBe('http://localhost:3000/api')
  })

  it('menormalisasi respons daftar berhalaman lewat unwrapList', () => {
    expect(
      unwrapList({
        success: true,
        data: { items: [{ id: 1 }], page: 2, limit: 10, total: 15 },
      }),
    ).toEqual({
      items: [{ id: 1 }],
      meta: { page: 2, limit: 10, total: 15 },
    })

    expect(unwrapList({ success: true, data: { items: null, page: 1, limit: 10, total: 0 } })).toEqual({
      items: [],
      meta: { page: 1, limit: 10, total: 0 },
    })
  })

  it('mengekstrak pesan validasi dan jaringan pada errorMessage', () => {
    expect(
      errorMessage({
        message: 'Validasi gagal',
        errors: { email: 'email sudah terdaftar' },
      }),
    ).toBe('email sudah terdaftar')

    expect(errorMessage(new TypeError('Failed to fetch'))).toContain('Tidak dapat terhubung ke server')
    expect(errorMessage({ message: 'Email atau password salah' })).toBe('Email atau password salah')
  })

  it('mengirim header Bearer dan membersihkan sesi saat 401 pada endpoint terproteksi', async () => {
    setToken('jwt-lama')
    const onUnauthorized = vi.fn()
    setUnauthorizedHandler(onUnauthorized)

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ success: false, message: 'Unauthorized' }),
      }),
    )

    await expect(request('/projects')).rejects.toThrow('Unauthorized')
    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/projects$/),
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer jwt-lama' }),
      }),
    )
    expect(getToken()).toBeNull()
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
  })

  it('tidak memicu handler 401 saat login gagal dengan auth: false', async () => {
    setToken('jwt-lama')
    const onUnauthorized = vi.fn()
    setUnauthorizedHandler(onUnauthorized)

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ success: false, message: 'Email atau password salah' }),
      }),
    )

    await expect(request('/auth/login', { method: 'POST', body: {}, auth: false })).rejects.toThrow(
      'Email atau password salah',
    )
    expect(getToken()).toBe('jwt-lama')
    expect(onUnauthorized).not.toHaveBeenCalled()
    clearToken()
  })

  it('mengonversi tipe payload task create dan update sesuai kontrak Go backend', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true, data: { id: 1 } }),
    })
    vi.stubGlobal('fetch', fetchMock)

    await taskApi.create({
      project_id: '3',
      title: 'Integrasi API',
      description: 'Hubungkan frontend',
      priority: 'high',
      due_date: '',
      assignee_id: '7',
    })

    const createBody = JSON.parse(fetchMock.mock.calls[0][1].body)
    expect(createBody).toEqual({
      project_id: 3,
      title: 'Integrasi API',
      description: 'Hubungkan frontend',
      priority: 'high',
      due_date: '',
      assignee_id: 7,
    })

    await taskApi.update(1, {
      title: 'Integrasi API',
      description: '',
      priority: 'medium',
      due_date: null,
      assignee_id: null,
      project_id: '3',
      status: 'in_progress',
    })

    const updateBody = JSON.parse(fetchMock.mock.calls[1][1].body)
    expect(updateBody).toEqual({
      title: 'Integrasi API',
      description: '',
      priority: 'medium',
      due_date: '',
      assignee_id: null,
      project_id: 3,
      status: 'in_progress',
    })
  })
})
