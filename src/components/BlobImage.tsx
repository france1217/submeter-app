import { useEffect, useRef } from 'react'

interface Props {
  blob: Blob
  alt: string
  className?: string
}

export function BlobImage({ blob, alt, className }: Props) {
  const ref = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const url = URL.createObjectURL(blob)
    if (ref.current) ref.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [blob])

  return <img ref={ref} alt={alt} className={className} />
}
