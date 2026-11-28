import { useState } from 'react'
import { ErrorBox, Field } from '../components/ui'

// Props: onSubmit(email, password), error (string), submitting (bool), onNavigate(path)
export default function LoginView({ onSubmit, error, submitting, onNavigate }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  return (
    <div className="auth-page">
      <div className="auth-side">
        <h1>TaskFlow</h1>
        <p>Kelola proyek, bagikan tugas, dan pantau progres tim dalam satu tempat.</p>
      </div>
      <form
        className="auth-card"
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit?.(email, password)
        }}
      >
        <h2>Masuk</h2>
        <p className="muted">Gunakan akun tim kamu.</p>
        <ErrorBox message={error} />
        <Field label="Email">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" required />
        </Field>
        <Field label="Kata sandi">
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        <button className="btn btn-primary btn-block" type="submit" disabled={submitting}>
          {submitting ? 'Memproses...' : 'Masuk'}
        </button>
        <p className="auth-foot">
          Belum punya akun?{' '}
          <a
            href="/register"
            onClick={(e) => {
              e.preventDefault()
              onNavigate?.('/register')
            }}
          >
            Daftar
          </a>
        </p>
      </form>
    </div>
  )
}
