import { useState } from 'react'
import { Empty, ErrorBox, Field, Loading, Pagination } from '../components/ui'

// Props:
//  projects [{id,name,description}], meta {page,limit,total}, loading, error, isManager
//  search, onSearch(text), onPageChange(page), onCreate({name,description}), onDelete(id)
//  openProjectId, onToggleMembers(id), members [{id,name,email}] (anggota proyek terbuka)
//  membersLoading, onAddMember(projectId, userId), onRemoveMember(projectId, userId)
//  onUpdate(id, {name,description})  -> mengubah proyek (hanya manager)
export default function ProjectsView({
  projects = [],
  meta = { page: 1, limit: 10, total: 0 },
  loading,
  error,
  isManager,
  search = '',
  onSearch,
  onPageChange,
  onCreate,
  onDelete,
  openProjectId,
  onToggleMembers,
  members = [],
  membersLoading,
  onAddMember,
  onRemoveMember,
  onUpdate,
}) {
  const [form, setForm] = useState({ name: '', description: '' })
  const [userId, setUserId] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({ name: '', description: '' })

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Proyek</h1>
          <p className="muted">Daftar proyek yang kamu kelola atau ikuti.</p>
        </div>
        <input
          className="search"
          type="search"
          placeholder="Cari proyek..."
          value={search}
          onChange={(e) => onSearch?.(e.target.value)}
        />
      </div>

      <ErrorBox message={error} />

      {isManager && (
        <form
          className="card form-card"
          onSubmit={(e) => {
            e.preventDefault()
            onCreate?.(form)
            setForm({ name: '', description: '' })
          }}
        >
          <h2>Proyek baru</h2>
          <div className="form-grid">
            <Field label="Nama proyek">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </Field>
            <Field label="Deskripsi">
              <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
          </div>
          <button className="btn btn-primary" type="submit">
            Simpan proyek
          </button>
        </form>
      )}

      {loading ? (
        <Loading />
      ) : projects.length === 0 ? (
        <Empty title="Belum ada proyek" hint={isManager ? 'Buat proyek pertama lewat formulir di atas.' : 'Kamu belum menjadi anggota proyek mana pun.'} />
      ) : (
        <>
          <ul className="grid">
            {projects.map((p) => {
              const open = openProjectId === p.id
              return (
                <li key={p.id} className="card project-card">
                  {editingId === p.id ? (
                    <form
                      className="edit-form"
                      onSubmit={(e) => {
                        e.preventDefault()
                        onUpdate?.(p.id, editForm)
                        setEditingId(null)
                      }}
                    >
                      <Field label="Nama proyek">
                        <input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required />
                      </Field>
                      <Field label="Deskripsi">
                        <input value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
                      </Field>
                      <div className="card-actions">
                        <button className="btn btn-primary btn-sm" type="submit">
                          Simpan
                        </button>
                        <button className="btn btn-ghost btn-sm" type="button" onClick={() => setEditingId(null)}>
                          Batal
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="card-head">
                        <h3>{p.name}</h3>
                        <small className="muted">ID {p.id}</small>
                      </div>
                      <p className="muted">{p.description || 'Tanpa deskripsi'}</p>
                    </>
                  )}
                  <div className="card-actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => onToggleMembers?.(p.id)}>
                      {open ? 'Tutup anggota' : 'Lihat anggota'}
                    </button>
                    {isManager && editingId !== p.id && (
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setEditingId(p.id)
                          setEditForm({ name: p.name, description: p.description ?? '' })
                        }}
                      >
                        Ubah
                      </button>
                    )}
                    {isManager && (
                      <button className="btn btn-danger btn-sm" onClick={() => window.confirm('Hapus proyek ini?') && onDelete?.(p.id)}>
                        Hapus
                      </button>
                    )}
                  </div>

                  {open && (
                    <div className="members">
                      <h4>Anggota</h4>
                      {membersLoading ? (
                        <Loading text="Memuat anggota..." />
                      ) : members.length === 0 ? (
                        <p className="muted">Belum ada anggota.</p>
                      ) : (
                        <ul className="member-list">
                          {members.map((m) => (
                            <li key={m.id}>
                              <span>
                                {m.name} <small className="muted">{m.email}</small>
                              </span>
                              {isManager && (
                                <button className="btn btn-ghost btn-sm" onClick={() => onRemoveMember?.(p.id, m.id)}>
                                  Keluarkan
                                </button>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                      {isManager && (
                        <form
                          className="inline-form"
                          onSubmit={(e) => {
                            e.preventDefault()
                            onAddMember?.(p.id, Number(userId))
                            setUserId('')
                          }}
                        >
                          <input type="number" min="1" placeholder="ID pengguna" value={userId} onChange={(e) => setUserId(e.target.value)} required />
                          <button className="btn btn-primary btn-sm" type="submit">
                            Tambah
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          <Pagination {...meta} onChange={onPageChange} />
        </>
      )}
    </section>
  )
}
