import { useNavigate } from 'react-router-dom'
import { Button } from '../components/Button'
import { EmptyState } from '../components/states'
import { strings } from '../strings'

export function NotFoundPage() {
  const navigate = useNavigate()
  return (
    <EmptyState
      title={strings.notFound.title}
      body={strings.notFound.body}
      action={<Button onClick={() => navigate('/')}>{strings.notFound.action}</Button>}
    />
  )
}
