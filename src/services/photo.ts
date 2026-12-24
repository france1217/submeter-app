import { fitWithin } from '../lib/image'
import type { Photo } from '../types'

const MAX_SIDE = 1280
const QUALITY = 0.8

async function decode(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    return image
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Shrinks a photo to a JPEG of at most 1280px. Throws if it is not a readable image. */
export async function compressPhoto(file: Blob): Promise<Omit<Photo, 'id'>> {
  // An <img> applies the camera's rotation for us, so the photo stays upright.
  const image = await decode(file)
  const { width, height } = fitWithin(image.naturalWidth, image.naturalHeight, MAX_SIDE)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas is not available')
  context.fillStyle = '#fff'
  context.fillRect(0, 0, width, height)
  context.drawImage(image, 0, 0, width, height)
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', QUALITY),
  )
  if (!blob) throw new Error('Could not compress the photo')
  return { blob, width, height }
}
