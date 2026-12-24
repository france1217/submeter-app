import { useLiveQuery } from 'dexie-react-hooks'
import { Download, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Notice } from '../components/Notice'
import { Page } from '../components/Page'
import { countData, readAllData, replaceAllData } from '../db/backup'
import { getLastBackup, setLastBackup } from '../db/settings'
import { packBackup, unpackBackup, type BackupData } from '../lib/backup'
import { toDateText } from '../lib/dates'
import { formatDate } from '../lib/format'
import { downloadFile } from '../services/share'
import { strings } from '../strings'

const text = strings.settings
const showDate = (time: string) => formatDate(toDateText(new Date(time)))

export function SettingsPage() {
  return (
    <Page title={text.title}>
      <BackupCard />
      <Card className="space-y-2">
        <h2 className="font-bold">{text.installTitle}</h2>
        <p>{text.installAndroid}</p>
        <p>{text.installIphone}</p>
        <p className="text-sm text-muted">{text.installNote}</p>
      </Card>
    </Page>
  )
}

function BackupCard() {
  const input = useRef<HTMLInputElement>(null)
  const status = useLiveQuery(async () => ({
    counts: await countData(),
    lastBackup: await getLastBackup(),
  }))
  const [busy, setBusy] = useState<'export' | 'check' | 'import'>()
  const [message, setMessage] = useState<{ tone: 'info' | 'error'; body: string }>()
  const [pending, setPending] = useState<BackupData>()

  async function run(step: NonNullable<typeof busy>, failure: string, action: () => Promise<void>) {
    setBusy(step)
    setMessage(undefined)
    try {
      await action()
    } catch {
      setMessage({ tone: 'error', body: failure })
    } finally {
      setBusy(undefined)
    }
  }

  const exportBackup = () =>
    run('export', text.exportFailed, async () => {
      const data = await readAllData()
      const name = `submeter-backup-${toDateText(new Date())}.zip`
      downloadFile(new File([packBackup(data)], name, { type: 'application/zip' }))
      await setLastBackup(data.exportedAt)
      setMessage({ tone: 'info', body: text.exported })
    })

  const checkFile = (file: File) =>
    run('check', text.importErrors.notABackup, async () => {
      const backup = unpackBackup(new Uint8Array(await file.arrayBuffer()))
      if (backup.ok) setPending(backup.value)
      else setMessage({ tone: 'error', body: text.importErrors[backup.error] })
    })

  const importBackup = (data: BackupData) =>
    run('import', text.importFailed, async () => {
      try {
        await replaceAllData(data)
      } finally {
        setPending(undefined)
      }
      setMessage({ tone: 'info', body: text.imported })
    })

  const counts = status?.counts
  return (
    <Card className="space-y-3">
      <h2 className="font-bold">{text.backupTitle}</h2>
      <p className="text-muted">{text.backupBody}</p>
      {status && counts && (
        <p className="rounded-xl bg-surface px-4 py-3 text-sm">
          <strong className="block">{text.counts(counts.rooms, counts.bills, counts.photos)}</strong>
          {status.lastBackup ? text.lastBackup(showDate(status.lastBackup)) : text.neverBackedUp}
        </p>
      )}
      <Button disabled={!!busy || !counts?.rooms} onClick={exportBackup}>
        <Download size={20} aria-hidden />
        {busy === 'export' ? text.exporting : text.export}
      </Button>
      <Button variant="secondary" disabled={!!busy} onClick={() => input.current?.click()}>
        <Upload size={20} aria-hidden />
        {busy === 'check' ? text.checking : text.import}
      </Button>
      <input
        ref={input}
        type="file"
        accept=".zip,application/zip"
        aria-label={text.import}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void checkFile(file)
        }}
      />
      {message && (
        <div role="status">
          <Notice tone={message.tone}>{message.body}</Notice>
        </div>
      )}

      {pending && counts && (
        <ConfirmDialog
          danger
          title={text.importTitle}
          confirmLabel={text.importConfirm}
          busy={busy === 'import'}
          onConfirm={() => importBackup(pending)}
          onCancel={() => setPending(undefined)}
        >
          <p>
            {text.importBody(showDate(pending.exportedAt))}{' '}
            <strong className="text-ink">
              {text.counts(pending.rooms.length, pending.bills.length, pending.photos.length)}
            </strong>
          </p>
          {counts.rooms > 0 && (
            <p className="mt-2 text-danger">
              {text.importWarning(text.counts(counts.rooms, counts.bills, counts.photos))}
            </p>
          )}
        </ConfirmDialog>
      )}
    </Card>
  )
}
