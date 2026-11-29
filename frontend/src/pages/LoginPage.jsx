import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { Loading } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import LoginView from '../views/LoginView'

export default function LoginPage() {
  const { isAuthenticated, loading, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const from = location.state?.from?.pathname
  const target = from && from !== '/login' && from !== '/register' ? from : '/tasks'

  if (loading) {
    return (
      <div className="page">
        <Loading text="Memeriksa sesi..." />
      </div>
    )
  }

  if (isAuthenticated) {
    return <Navigate to={target} replace />
  }

  const handleSubmit = async (email, password) => {
    setError('')
    setSubmitting(true)
    try {
      await login(email, password)
      navigate(target, { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return <LoginView error={error} submitting={submitting} onNavigate={navigate} onSubmit={handleSubmit} />
}
