import { ChevronDown } from 'lucide-react'
import { useId, type ReactNode } from 'react'

interface Props {
  label: string
  value: string
  onChange: (value: string) => void
  children: ReactNode
}

export function SelectField({ label, value, onChange, children }: Props) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-h-14 w-full rounded-xl border border-field appearance-none truncate bg-white pr-11 pl-4 text-lg"
        >
          {children}
        </select>
        <ChevronDown
          size={20}
          className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted"
          aria-hidden
        />
      </div>
    </div>
  )
}
