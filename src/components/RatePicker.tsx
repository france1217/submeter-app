import { ExternalLink } from 'lucide-react'
import { formatMonth, formatRate } from '../lib/format'
import { findPreset, resolveRate, type RateDraft, type RateField } from '../lib/rateDraft'
import { isRateCurrent } from '../lib/rates'
import type { LoadedRates } from '../services/rates'
import { strings } from '../strings'
import { Notice } from './Notice'
import { NumberField } from './NumberField'
import { SelectField } from './SelectField'

const text = strings.rate
const options = ['preset', 'custom', 'mainBill'] as const

interface Props {
  draft: RateDraft
  onChange: (draft: RateDraft) => void
  /** undefined = still loading, null = no rates available */
  loaded: LoadedRates | null | undefined
  onRetry: () => void
  today: string
  showErrors: boolean
}

export function RatePicker({ draft, onChange, loaded, onRetry, today, showErrors }: Props) {
  const resolved = resolveRate(draft, loaded?.rates ?? [])
  const set = (changes: Partial<RateDraft>) => onChange({ ...draft, ...changes })
  const errorFor = (field: RateField) => {
    const error = resolved.ok ? undefined : resolved.errors.find((entry) => entry.field === field)
    // Explain bad input right away, but nag about blanks only after saving.
    return error && (showErrors || error.reason !== 'empty')
      ? text.errors[error.reason]
      : undefined
  }

  return (
    <fieldset className="space-y-4">
      <legend className="mb-2 text-sm font-semibold">{text.legend}</legend>
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-surface p-1">
        {options.map((type) => (
          <label
            key={type}
            className="flex min-h-12 cursor-pointer items-center justify-center rounded-lg px-1 text-center text-sm leading-tight font-semibold text-muted has-checked:bg-white has-checked:text-brand has-checked:shadow-card has-focus-visible:outline-3 has-focus-visible:outline-[#d99a00]"
          >
            <input
              type="radio"
              name="rate-type"
              className="sr-only"
              checked={draft.type === type}
              onChange={() => set({ type })}
            />
            {text.options[type]}
          </label>
        ))}
      </div>

      {draft.type === 'preset' && (
        <PresetFields {...{ draft, set, loaded, onRetry, today }} />
      )}
      {draft.type === 'custom' && (
        <NumberField
          label={text.customLabel}
          hint={text.customHint}
          value={draft.custom}
          onChange={(custom) => set({ custom })}
          error={errorFor('custom')}
        />
      )}
      {draft.type === 'mainBill' && (
        <>
          <NumberField
            label={text.mainTotal}
            value={draft.mainTotal}
            onChange={(mainTotal) => set({ mainTotal })}
            error={errorFor('mainTotal')}
          />
          <NumberField
            label={text.mainKwh}
            value={draft.mainKwh}
            onChange={(mainKwh) => set({ mainKwh })}
            error={errorFor('mainKwh')}
          />
          {resolved.ok && (
            <Notice>
              {text.mainResult}: <strong>{formatRate(resolved.value.rate)}</strong> / kWh
            </Notice>
          )}
        </>
      )}
    </fieldset>
  )
}

interface PresetProps extends Pick<Props, 'draft' | 'loaded' | 'onRetry' | 'today'> {
  set: (changes: Partial<RateDraft>) => void
}

function PresetFields({ draft, set, loaded, onRetry, today }: PresetProps) {
  if (loaded === undefined) {
    return (
      <p role="status" className="text-muted">
        {strings.states.loading}
      </p>
    )
  }
  const preset = findPreset(loaded?.rates ?? [], draft.provider)
  if (!loaded || !preset) {
    return (
      <Notice tone="error">
        {text.unavailable}{' '}
        <button type="button" className="min-h-10 font-bold underline" onClick={onRetry}>
          {strings.states.retry}
        </button>
      </Notice>
    )
  }
  return (
    <>
      <SelectField
        label={text.provider}
        value={preset.provider}
        onChange={(provider) => set({ provider })}
      >
        {loaded.rates.map((rate) => (
          <option key={rate.provider}>{rate.provider}</option>
        ))}
      </SelectField>
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-2xl font-bold tabular-nums">
            {formatRate(preset.rate)} <span className="text-base font-medium">/ kWh</span>
          </p>
          <p className="text-sm text-muted">
            {text.effective}: {formatMonth(preset.effectiveMonth)}
          </p>
        </div>
        <a
          href={preset.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-12 items-center gap-1.5 text-sm font-semibold text-brand underline"
        >
          {text.source}
          <ExternalLink size={16} aria-hidden />
        </a>
      </div>
      {preset.isSample && <Notice tone="warn">{text.sampleWarning}</Notice>}
      {!isRateCurrent(preset.effectiveMonth, today) && (
        <Notice tone="warn">{text.oldMonth(formatMonth(preset.effectiveMonth))}</Notice>
      )}
      {loaded.fromCache && <Notice>{text.offline}</Notice>}
    </>
  )
}
