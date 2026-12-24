import { PageTitle } from '../components/PageTitle'
import { EmptyState } from '../components/states'
import { strings } from '../strings'

export function RoomsPage() {
  return (
    <>
      <PageTitle>{strings.rooms.title}</PageTitle>
      <EmptyState title={strings.rooms.emptyTitle} body={strings.rooms.emptyBody} />
    </>
  )
}
