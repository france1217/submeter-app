import { billPeriod, billRows, splitRows, type BillRow } from '../lib/billView'
import { formatDate, formatPeso } from '../lib/format'
import { toDateText } from '../lib/dates'
import { strings } from '../strings'
import type { Bill } from '../types'

const WIDTH = 1080
const PAD = 72
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
const INK = '#14201d'
const MUTED = '#56645f'

interface TextStyle {
  size: number
  weight?: number
  color?: string
  align?: 'left' | 'right'
  maxWidth?: number
}

function drawText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  baseline: number,
  { size, weight = 400, color = INK, align = 'left', maxWidth = WIDTH - PAD * 2 }: TextStyle,
) {
  context.textAlign = align
  context.fillStyle = color
  // Shrink long names to fit instead of cutting them off.
  let fitted = size
  do {
    context.font = `${weight} ${fitted}px ${FONT}`
  } while (context.measureText(text).width > maxWidth && (fitted -= 2) > 16)
  context.fillText(text, x, baseline, maxWidth)
}

/** Draws the bill as a PNG that is easy to read in a chat app. */
export async function renderBillImage(bill: Bill): Promise<Blob> {
  const rows = billRows(bill)
  const shares = splitRows(bill)
  const rowHeight = (row: BillRow) => (row.note ? 120 : 92)
  const height =
    250 + // header
    300 + // total
    rows.reduce((sum, row) => sum + rowHeight(row), 0) +
    (shares.length > 0 ? 100 + shares.length * 84 : 0) +
    110 // footer

  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas is not available')
  const right = WIDTH - PAD

  context.fillStyle = '#fff'
  context.fillRect(0, 0, WIDTH, height)

  context.fillStyle = '#0f4c45'
  context.fillRect(0, 0, WIDTH, 250)
  drawText(context, strings.bill.imageTitle, PAD, 78, { size: 32, weight: 600, color: '#ffc53d' })
  drawText(context, bill.roomName, PAD, 150, { size: 62, weight: 700, color: '#fff' })
  const tenant = bill.tenantName ? `${bill.tenantName} · ` : ''
  drawText(context, tenant + billPeriod(bill), PAD, 206, { size: 34, color: '#dcebe8' })

  drawText(context, strings.bill.total, PAD, 330, { size: 36, color: MUTED })
  drawText(context, formatPeso(bill.amountCentavos), PAD, 436, { size: 104, weight: 700 })
  const status = bill.paidAt
    ? strings.bill.paidOn(formatDate(toDateText(new Date(bill.paidAt))))
    : strings.bill.unpaid
  drawText(context, status, PAD, 498, {
    size: 34,
    weight: 600,
    color: bill.paidAt ? '#17663a' : '#b3261e',
  })

  let y = 550
  const line = () => {
    context.fillStyle = '#dbe2df'
    context.fillRect(PAD, y, WIDTH - PAD * 2, 2)
  }
  for (const row of rows) {
    line()
    drawText(context, row.label, PAD, y + 58, { size: 36, maxWidth: 520 })
    drawText(context, row.value, right, y + 58, {
      size: 40,
      weight: 700,
      align: 'right',
      maxWidth: 390,
    })
    if (row.note) drawText(context, row.note, PAD, y + 98, { size: 28, color: MUTED })
    y += rowHeight(row)
  }

  if (shares.length > 0) {
    line()
    drawText(context, strings.bill.splitTitle(bill.splitCount ?? 0), PAD, y + 66, {
      size: 36,
      weight: 700,
    })
    y += 100
    for (const share of shares) {
      drawText(context, share.label, PAD, y + 42, { size: 36, maxWidth: 300 })
      drawText(context, share.value, right, y + 42, {
        size: 38,
        weight: 600,
        align: 'right',
        maxWidth: 600,
      })
      y += 84
    }
  }
  line()
  drawText(context, strings.bill.imageFooter, PAD, y + 64, { size: 28, color: MUTED })

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Could not create the image')
  return blob
}
