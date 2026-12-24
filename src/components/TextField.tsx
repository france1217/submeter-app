import { useId, type InputHTMLAttributes } from 'react'

export interface TextFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'id'> {
  label: string
  value: string
  onChange: (value: string) => void
  hint?: string
  error?: string
}

export function TextField({
  label,
  value,
  onChange,
  hint,
  error,
  className = '',
  ...rest
}: TextFieldProps) {
  const id = useId()
  const message = error ?? hint

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-base font-semibold">
        {label}
      </label>
      <input
        autoComplete="off"
        {...rest}
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? `${id}-message` : undefined}
        className={`min-h-14 w-full rounded-xl border-2 bg-white px-4 text-lg ${error ? 'border-danger' : 'border-line'} ${className}`}
      />
      {message && (
        <p
          id={`${id}-message`}
          role={error ? 'alert' : undefined}
          className={`mt-1.5 text-sm ${error ? 'font-medium text-danger' : 'text-muted'}`}
        >
          {message}
        </p>
      )}
    </div>
  )
}
