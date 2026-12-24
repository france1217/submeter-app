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
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-14 w-full rounded-xl border border-field bg-white px-3 text-lg"
      >
        {children}
      </select>
    </div>
  )
}
