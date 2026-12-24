import { TextField, type TextFieldProps } from './TextField'

interface Props extends Omit<TextFieldProps, 'type' | 'inputMode'> {
  /** Whole numbers only, such as number of occupants. */
  whole?: boolean
}

/**
 * Opens the phone's numeric keypad. It stays a text input and keeps the raw
 * text, because type="number" silently drops invalid input we need to explain.
 */
export function NumberField({ whole = false, className = '', ...rest }: Props) {
  return (
    <TextField
      {...rest}
      type="text"
      inputMode={whole ? 'numeric' : 'decimal'}
      className={`text-2xl font-semibold tabular-nums ${className}`}
    />
  )
}
