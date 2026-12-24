import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'danger'

const variants: Record<Variant, string> = {
  primary: 'bg-brand text-white active:bg-brand-dark',
  secondary: 'border-2 border-brand bg-white text-brand active:bg-surface',
  danger: 'bg-danger text-white active:brightness-90',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

export function Button({ variant = 'primary', type = 'button', className = '', ...rest }: Props) {
  return (
    <button
      type={type}
      className={`min-h-14 w-full rounded-xl px-5 py-3 text-lg font-semibold disabled:opacity-50 ${variants[variant]} ${className}`}
      {...rest}
    />
  )
}
