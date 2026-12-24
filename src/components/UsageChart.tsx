import { useState } from 'react'
import { formatKwh, formatMonth, formatReading } from '../lib/format'
import { niceMax, type MonthUsage } from '../lib/history'
import { strings } from '../strings'

const HEIGHT = 140
const text = strings.history

/** Monthly kWh bars. Tap or hover a month to read it; the bill list has every value. */
export function UsageChart({ months }: { months: MonthUsage[] }) {
  const [picked, setPicked] = useState<string>()
  const selected = months.find((entry) => entry.month === picked) ?? months[months.length - 1]
  if (!selected) return null

  const max = niceMax(Math.max(...months.map((entry) => entry.kwh ?? 0)))
  const describe = ({ kwh }: MonthUsage) => (kwh === null ? text.noReading : formatKwh(kwh))
  const every = months.length > 6 ? 2 : 1

  return (
    <figure>
      <figcaption className="flex items-end justify-between gap-3">
        <span className="text-sm font-semibold">{text.chartTitle}</span>
        <span className="text-right" aria-live="polite">
          <span className="block text-xl leading-tight font-bold tabular-nums">
            {describe(selected)}
          </span>
          <span className="block text-sm text-muted">{formatMonth(selected.month)}</span>
        </span>
      </figcaption>

      <div className="mt-4 flex gap-2">
        <div
          className="relative w-8 shrink-0 text-right text-xs text-muted tabular-nums"
          style={{ height: HEIGHT }}
          aria-hidden
        >
          {[max, max / 2, 0].map((tick) => (
            <span
              key={tick}
              className="absolute right-0 -translate-y-1/2"
              style={{ top: HEIGHT * (1 - tick / max) }}
            >
              {formatReading(tick)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          {[0, HEIGHT / 2, HEIGHT].map((top) => (
            <span key={top} className="absolute inset-x-0 h-px bg-line" style={{ top }} aria-hidden />
          ))}
          <div className="relative flex">
            {months.map((entry, index) => {
              const active = entry.month === selected.month
              const labelled = (months.length - 1 - index) % every === 0
              return (
                <button
                  key={entry.month}
                  type="button"
                  aria-pressed={active}
                  aria-label={`${formatMonth(entry.month)}: ${describe(entry)}`}
                  onClick={() => setPicked(entry.month)}
                  onFocus={() => setPicked(entry.month)}
                  onPointerEnter={() => setPicked(entry.month)}
                  className="min-w-0 flex-1"
                >
                  <span className="flex items-end justify-center" style={{ height: HEIGHT }}>
                    <span
                      className={`w-3/5 max-w-6 rounded-t bg-[#0b8a72] transition-opacity ${active ? '' : 'opacity-55'}`}
                      style={{ height: ((entry.kwh ?? 0) / max) * HEIGHT }}
                    />
                  </span>
                  <span
                    className={`block h-6 pt-1.5 text-center text-xs whitespace-nowrap ${active ? 'font-bold text-ink' : 'text-muted'}`}
                  >
                    {labelled && formatMonth(entry.month).slice(0, 3)}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </figure>
  )
}
