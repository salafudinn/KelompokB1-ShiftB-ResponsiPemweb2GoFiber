import { useState } from 'react'
import { ErrorBox, Field } from '../components/ui'

// Props: onSubmit({name,email,password}), error, submitting, onNavigate(path)
export default function RegisterView({ onSubmit, error, submitting, onNavigate }) {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  return (
    <div className="auth-page">
      <div className="auth-side">
        <h1>Bergabung dengan tim</h1>
        <p>Buat akun untuk melihat proyek, mengerjakan tugas, dan berdiskusi lewat komentar.</p>
      </div>
      <form
        className="auth-card"
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit?.(form)
        }}
      >
        <h2>Daftar</h2>
        <p className="muted">Akun baru otomatis berperan sebagai anggota.</p>
        <ErrorBox message={error} />
        <Field label="Nama lengkap">
          <input value={form.name} onChange={set('name')} required />
        </Field>
        <Field label="Email">
          <input type="email" value={form.email} onChange={set('email')} required />
        </Field>
        <Field label="Kata sandi" hint="Minimal 6 karakter">
          <input type="password" minLength={6} value={form.password} onChange={set('password')} required />
        </Field>
        <button className="btn btn-primary btn-block" type="submit" disabled={submitting}>
          {submitting ? 'Memproses...' : 'Daftar'}
        </button>
        <p className="auth-foot">
          Sudah punya akun?{' '}
          <a
            href="/login"
            onClick={(e) => {
              e.preventDefault()
              onNavigate?.('/login')
            }}
          >
            Masuk
          </a>
        </p>
      </form>
    </div>
  )
}
