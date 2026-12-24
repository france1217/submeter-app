import { Page } from '../components/Page'
import { EmptyState } from '../components/states'
import { strings } from '../strings'

export function SettingsPage() {
  return (
    <Page title={strings.settings.title}>
      <EmptyState title={strings.settings.emptyTitle} body={strings.settings.emptyBody} />
    </Page>
  )
}
