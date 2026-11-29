import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { Loading } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import RegisterView from '../views/RegisterView'

export default function RegisterPage() {
  const { isAuthenticated, loading, register } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (loading) {
    return (
      <div className="page">
        <Loading text="Memeriksa sesi..." />
      </div>
    )
  }

  if (isAuthenticated) {
    return <Navigate to="/tasks" replace />
  }

  const handleSubmit = async (form) => {
    setError('')
    setSubmitting(true)
    try {
      await register(form)
      navigate('/login', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return <RegisterView error={error} submitting={submitting} onNavigate={navigate} onSubmit={handleSubmit} />
}
