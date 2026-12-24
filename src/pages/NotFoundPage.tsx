import { Link } from 'react-router-dom'
import { buttonClass } from '../components/buttonClass'
import { Page } from '../components/Page'
import { EmptyState } from '../components/states'
import { strings } from '../strings'

interface Props {
  title?: string
  body?: string
}

export function NotFoundPage({
  title = strings.notFound.title,
  body = strings.notFound.body,
}: Props) {
  return (
    <Page title={strings.appName} back="/">
      <EmptyState
        title={title}
        body={body}
        action={
          <Link to="/" className={buttonClass()}>
            {strings.notFound.action}
          </Link>
        }
      />
    </Page>
  )
}
