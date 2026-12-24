import { Camera, ImageUp, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { compressPhoto } from '../services/photo'
import { strings } from '../strings'
import type { Photo } from '../types'
import { BlobImage } from './BlobImage'
import { Button } from './Button'
import { buttonClass } from './buttonClass'
import { Notice } from './Notice'

type NewPhoto = Omit<Photo, 'id'>
const text = strings.photo

interface Props {
  photo: NewPhoto | null
  onChange: (photo: NewPhoto | null) => void
  busy: boolean
  onBusy: (busy: boolean) => void
}

export function PhotoPicker({ photo, onChange, busy, onBusy }: Props) {
  const [failed, setFailed] = useState(false)

  async function pick(file: File) {
    onBusy(true)
    setFailed(false)
    try {
      onChange(await compressPhoto(file))
    } catch {
      setFailed(true)
    } finally {
      onBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      {photo && (
        <>
          <BlobImage
            blob={photo.blob}
            alt={text.alt}
            className="max-h-72 w-full rounded-xl bg-surface object-contain"
          />
          <Button variant="dangerOutline" onClick={() => onChange(null)}>
            <Trash2 size={18} aria-hidden />
            {text.remove}
          </Button>
        </>
      )}
      {!photo && (
        <div className="grid grid-cols-2 gap-3">
          <FileButton camera disabled={busy} onPick={pick}>
            <Camera size={20} aria-hidden />
            {text.take}
          </FileButton>
          <FileButton disabled={busy} onPick={pick}>
            <ImageUp size={20} aria-hidden />
            {text.upload}
          </FileButton>
        </div>
      )}
      {busy && (
        <p role="status" className="text-sm text-muted">
          {text.processing}
        </p>
      )}
      {failed && <Notice tone="error">{text.failed}</Notice>}
    </div>
  )
}

interface FileButtonProps {
  camera?: boolean
  disabled: boolean
  onPick: (file: File) => void
  children: ReactNode
}

function FileButton({ camera = false, disabled, onPick, children }: FileButtonProps) {
  return (
    <label
      className={`${buttonClass('secondary')} cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#d99a00] has-disabled:opacity-50`}
    >
      {children}
      <input
        type="file"
        accept="image/*"
        capture={camera ? 'environment' : undefined}
        disabled={disabled}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = '' // Lets the same file be picked again.
          if (file) onPick(file)
        }}
      />
    </label>
  )
}
