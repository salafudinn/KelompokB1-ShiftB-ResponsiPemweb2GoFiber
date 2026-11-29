import { useNavigate } from 'react-router-dom'
import NotFoundView from '../views/NotFoundView'

export default function NotFoundPage() {
  const navigate = useNavigate()
  return <NotFoundView onNavigate={navigate} />
}
