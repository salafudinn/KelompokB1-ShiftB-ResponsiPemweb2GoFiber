import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { AuthProvider } from '../context/AuthContext'

function jsonResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  }
}

function renderApp(initialEntries = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('Integrasi frontend TaskFlow dengan API backend', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  it('mengarahkan pengguna tanpa sesi ke halaman login lalu masuk ke daftar tugas', async () => {
    const fetchMock = vi.fn(async (url, opts) => {
      if (url.endsWith('/auth/login') && opts.method === 'POST') {
        return jsonResponse({
          success: true,
          message: 'Login berhasil',
          data: {
            token: 'token-manager',
            user: { id: 1, name: 'Budi Manager', email: 'budi@mail.com', role: 'manager' },
          },
        })
      }
      if (url.includes('/projects')) {
        return jsonResponse({
          success: true,
          data: { items: [{ id: 1, name: 'Website Kampus' }], page: 1, limit: 100, total: 1 },
        })
      }
      if (url.includes('/tasks')) {
        return jsonResponse({
          success: true,
          data: {
            items: [
              {
                id: 10,
                title: 'Susun integrasi API',
                status: 'in_progress',
                priority: 'high',
                due_date: '2026-12-05T00:00:00Z',
                project: { id: 1, name: 'Website Kampus' },
                assignee: { id: 2, name: 'Sari Anggota' },
              },
            ],
            page: 1,
            limit: 10,
            total: 1,
          },
        })
      }
      return jsonResponse({ success: false, message: 'Not Found' }, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    renderApp(['/tasks'])

    expect(await screen.findByRole('heading', { name: 'Masuk' })).toBeInTheDocument()

    fireEvent.change(screen.getByPlaceholderText('nama@email.com'), { target: { value: 'budi@mail.com' } })
    fireEvent.change(screen.getByLabelText('Kata sandi'), { target: { value: 'rahasia123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Masuk' }))

    expect(await screen.findByText('Susun integrasi API')).toBeInTheDocument()
    expect(screen.getByText('Budi Manager')).toBeInTheDocument()
    expect(window.localStorage.getItem('taskflow_token')).toBe('token-manager')
  })

  it('menampilkan error validasi backend saat register gagal dan mengarahkan ke login saat sukses', async () => {
    let attempt = 0
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url) => {
        if (url.endsWith('/auth/register')) {
          attempt += 1
          if (attempt === 1) {
            return jsonResponse(
              {
                success: false,
                message: 'Validasi gagal',
                errors: { email: 'email sudah terdaftar' },
              },
              422,
            )
          }
          return jsonResponse(
            {
              success: true,
              message: 'Registrasi berhasil',
              data: { id: 4, name: 'Ani', email: 'ani@mail.com', role: 'anggota' },
            },
            201,
          )
        }
        return jsonResponse({ success: false, message: 'Not Found' }, 404)
      }),
    )

    renderApp(['/register'])

    fireEvent.change(screen.getByLabelText('Nama lengkap'), { target: { value: 'Ani' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ani@mail.com' } })
    fireEvent.change(screen.getByLabelText(/Kata sandi/), { target: { value: 'secret123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Daftar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('email sudah terdaftar')

    fireEvent.click(screen.getByRole('button', { name: 'Daftar' }))
    expect(await screen.findByRole('heading', { name: 'Masuk' })).toBeInTheDocument()
  })

  it('memulihkan sesi dari /auth/profile lalu mengelola proyek dan anggota sebagai manager', async () => {
    window.localStorage.setItem('taskflow_token', 'token-manager')

    let projects = [{ id: 1, name: 'Proyek Alpha', description: 'Awal' }]
    let members = [{ id: 2, name: 'Sari Anggota', email: 'sari@mail.com', role: 'anggota' }]

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, opts) => {
        if (url.endsWith('/auth/profile')) {
          return jsonResponse({
            success: true,
            data: { id: 1, name: 'Budi Manager', email: 'budi@mail.com', role: 'manager' },
          })
        }
        if (url.endsWith('/projects/1/members') && opts.method === 'GET') {
          return jsonResponse({ success: true, data: members })
        }
        if (url.endsWith('/projects/1/members') && opts.method === 'POST') {
          const body = JSON.parse(opts.body)
          members = [...members, { id: body.user_id, name: 'Dewi', email: 'dewi@mail.com', role: 'anggota' }]
          return jsonResponse({ success: true, data: { project_id: 1, user_id: body.user_id } }, 201)
        }
        if (url.includes('/projects') && opts.method === 'GET') {
          return jsonResponse({
            success: true,
            data: { items: projects, page: 1, limit: 10, total: projects.length },
          })
        }
        if (url.endsWith('/projects') && opts.method === 'POST') {
          const body = JSON.parse(opts.body)
          projects = [{ id: 2, ...body }, ...projects]
          return jsonResponse({ success: true, data: projects[0] }, 201)
        }
        return jsonResponse({ success: false, message: 'Not Found' }, 404)
      }),
    )

    renderApp(['/projects'])

    expect(await screen.findByText('Proyek Alpha')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Nama proyek'), { target: { value: 'Proyek Beta' } })
    fireEvent.change(screen.getByLabelText('Deskripsi'), { target: { value: 'Baru' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan proyek' }))

    expect(await screen.findByText('Proyek Beta')).toBeInTheDocument()

    const toggleButtons = screen.getAllByRole('button', { name: 'Lihat anggota' })
    fireEvent.click(toggleButtons[1])
    expect(await screen.findByText('Sari Anggota')).toBeInTheDocument()

    fireEvent.change(screen.getByPlaceholderText('ID pengguna'), { target: { value: '5' } })
    fireEvent.click(screen.getByRole('button', { name: 'Tambah' }))
    expect(await screen.findByText('Dewi')).toBeInTheDocument()
  })

  it('mendukung filter tugas, tambah tugas manager, serta alur detail tugas dan komentar untuk anggota', async () => {
    window.localStorage.setItem('taskflow_token', 'token-anggota')

    let task = {
      id: 7,
      project_id: 1,
      title: 'Buat halaman login',
      description: 'Integrasi JWT',
      status: 'todo',
      priority: 'medium',
      due_date: '2026-12-10T00:00:00Z',
      assignee_id: 2,
      project: { id: 1, name: 'Website Kampus' },
      assignee: { id: 2, name: 'Sari Anggota' },
    }
    let comments = [
      {
        id: 1,
        task_id: 7,
        user_id: 1,
        content: 'Tolong segera dikerjakan',
        created_at: '2026-11-28T10:00:00Z',
        user: { id: 1, name: 'Budi Manager' },
      },
    ]

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, opts) => {
        if (url.endsWith('/auth/profile')) {
          return jsonResponse({
            success: true,
            data: { id: 2, name: 'Sari Anggota', email: 'sari@mail.com', role: 'anggota' },
          })
        }
        if (url.includes('/projects?') || url.endsWith('/projects')) {
          return jsonResponse({
            success: true,
            data: { items: [{ id: 1, name: 'Website Kampus' }], page: 1, limit: 100, total: 1 },
          })
        }
        if (url.endsWith('/projects/1/members')) {
          return jsonResponse({
            success: true,
            data: [{ id: 2, name: 'Sari Anggota', email: 'sari@mail.com', role: 'anggota' }],
          })
        }
        if (url.includes('/tasks/7/comments') && opts.method === 'GET') {
          return jsonResponse({ success: true, data: comments })
        }
        if (url.includes('/tasks/7/comments') && opts.method === 'POST') {
          const body = JSON.parse(opts.body)
          const created = {
            id: 2,
            task_id: 7,
            user_id: 2,
            content: body.content,
            created_at: '2026-11-29T12:00:00Z',
            user: { id: 2, name: 'Sari Anggota' },
          }
          comments = [...comments, created]
          return jsonResponse({ success: true, data: created }, 201)
        }
        if (url.endsWith('/tasks/7') && opts.method === 'GET') {
          return jsonResponse({ success: true, data: task })
        }
        if (url.endsWith('/tasks/7') && opts.method === 'PUT') {
          const body = JSON.parse(opts.body)
          task = { ...task, status: body.status }
          return jsonResponse({ success: true, data: task })
        }
        if (url.includes('/tasks')) {
          return jsonResponse({
            success: true,
            data: { items: [task], page: 1, limit: 10, total: 1 },
          })
        }
        if (url.endsWith('/auth/logout')) {
          return jsonResponse({ success: true, message: 'Logout berhasil', data: null })
        }
        return jsonResponse({ success: false, message: 'Not Found' }, 404)
      }),
    )

    renderApp(['/tasks'])

    expect(await screen.findByText('Buat halaman login')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Tugas baru' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByText('Buat halaman login'))

    expect(await screen.findByRole('heading', { name: 'Buat halaman login' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ubah tugas' })).not.toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Ubah status'), { target: { value: 'in_progress' } })
    await waitFor(() => {
      expect(screen.getByLabelText('Ubah status')).toHaveValue('in_progress')
    })

    fireEvent.change(screen.getByPlaceholderText('Tulis komentar (maks. 500 karakter)'), {
      target: { value: 'Sedang dikerjakan' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Kirim komentar' }))

    expect(await screen.findByText('Sedang dikerjakan')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Keluar' }))
    expect(await screen.findByRole('heading', { name: 'Masuk' })).toBeInTheDocument()
    expect(window.localStorage.getItem('taskflow_token')).toBeNull()
  })

  it('mengizinkan manager membuat tugas dengan anggota proyek, menyaring daftar, serta mengubah/menghapus tugas dan komentar', async () => {
    window.localStorage.setItem('taskflow_token', 'token-manager')

    let tasks = []
    let comments = [
      {
        id: 1,
        task_id: 21,
        user_id: 1,
        content: 'Catatan awal',
        created_at: '2026-11-28T10:00:00Z',
        user: { id: 1, name: 'Budi Manager' },
      },
    ]

    const fetchMock = vi.fn(async (url, opts = {}) => {
      const method = opts.method || 'GET'
      if (url.endsWith('/auth/profile')) {
        return jsonResponse({
          success: true,
          data: { id: 1, name: 'Budi Manager', email: 'budi@mail.com', role: 'manager' },
        })
      }
      if (url.includes('/projects/1/members')) {
        return jsonResponse({
          success: true,
          data: [{ id: 2, name: 'Sari Anggota', email: 'sari@mail.com', role: 'anggota' }],
        })
      }
      if (url.includes('/projects')) {
        return jsonResponse({
          success: true,
          data: { items: [{ id: 1, name: 'Website Kampus' }], page: 1, limit: 100, total: 1 },
        })
      }
      if (url.endsWith('/tasks/21/comments') && method === 'GET') {
        return jsonResponse({ success: true, data: comments })
      }
      if (url.endsWith('/comments/1') && method === 'PUT') {
        const body = JSON.parse(opts.body)
        comments = comments.map((c) => (c.id === 1 ? { ...c, content: body.content } : c))
        return jsonResponse({ success: true, data: comments[0] })
      }
      if (url.endsWith('/comments/1') && method === 'DELETE') {
        comments = []
        return jsonResponse({ success: true, data: null })
      }
      if (url.endsWith('/tasks/21') && method === 'GET') {
        return jsonResponse({ success: true, data: tasks[0] })
      }
      if (url.endsWith('/tasks/21') && method === 'PUT') {
        const body = JSON.parse(opts.body)
        tasks = [{ ...tasks[0], ...body }]
        return jsonResponse({ success: true, data: tasks[0] })
      }
      if (url.endsWith('/tasks/21') && method === 'DELETE') {
        tasks = []
        return jsonResponse({ success: true, data: null })
      }
      if (url.endsWith('/tasks') && method === 'POST') {
        const body = JSON.parse(opts.body)
        const created = {
          id: 21,
          ...body,
          status: 'todo',
          project: { id: 1, name: 'Website Kampus' },
          assignee: { id: 2, name: 'Sari Anggota' },
        }
        tasks = [created]
        return jsonResponse({ success: true, data: created }, 201)
      }
      if (url.includes('/tasks') && method === 'GET') {
        return jsonResponse({
          success: true,
          data: { items: tasks, page: 1, limit: 10, total: tasks.length },
        })
      }
      return jsonResponse({ success: false, message: 'Not Found' }, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    renderApp(['/tasks'])

    expect(await screen.findByRole('heading', { name: 'Tugas baru' })).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Judul'), { target: { value: 'Deploy produksi' } })
    fireEvent.change(screen.getByLabelText('Proyek'), { target: { value: '1' } })

    expect(await screen.findByRole('option', { name: 'Sari Anggota' })).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/Penanggung jawab/), { target: { value: '2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan tugas' }))

    expect(await screen.findByText('Deploy produksi')).toBeInTheDocument()

    const statusFilter = screen.getAllByRole('combobox')[0]
    fireEvent.change(statusFilter, { target: { value: 'todo' } })
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('status=todo'), expect.anything())
    })

    fireEvent.click(screen.getByText('Deploy produksi'))
    expect(await screen.findByRole('heading', { name: 'Deploy produksi' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Ubah' }))
    fireEvent.change(screen.getByDisplayValue('Catatan awal'), { target: { value: 'Catatan diperbarui' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan' }))
    expect(await screen.findByText('Catatan diperbarui')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Hapus' }))
    await waitFor(() => {
      expect(screen.queryByText('Catatan diperbarui')).not.toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Ubah tugas' }))
    fireEvent.change(screen.getByDisplayValue('Deploy produksi'), { target: { value: 'Deploy final' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan perubahan' }))
    expect(await screen.findByRole('heading', { name: 'Deploy final' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Hapus tugas' }))
    expect(await screen.findByRole('heading', { name: 'Tugas baru' })).toBeInTheDocument()
  })

  it('menghapus token dan mengarahkan ke login bila /auth/profile mengembalikan 401', async () => {
    window.localStorage.setItem('taskflow_token', 'token-expired')

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ success: false, message: 'Unauthorized' }, 401)),
    )

    renderApp(['/projects'])
    expect(await screen.findByRole('heading', { name: 'Masuk' })).toBeInTheDocument()
    expect(window.localStorage.getItem('taskflow_token')).toBeNull()
  })

  it('menampilkan halaman 404 untuk rute tidak dikenal', async () => {
    renderApp(['/halaman-tidak-ada'])
    expect(await screen.findByRole('heading', { name: '404' })).toBeInTheDocument()
  })
})
