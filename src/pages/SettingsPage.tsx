import { PageTitle } from '../components/PageTitle'
import { EmptyState } from '../components/states'
import { strings } from '../strings'

export function SettingsPage() {
  return (
    <>
      <PageTitle>{strings.settings.title}</PageTitle>
      <EmptyState title={strings.settings.emptyTitle} body={strings.settings.emptyBody} />
    </>
  )
}
