export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'dangerOutline'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-white active:bg-brand-dark',
  secondary: 'border border-field bg-white text-brand active:bg-brand-soft',
  danger: 'bg-danger text-white active:brightness-90',
  dangerOutline: 'border border-line bg-white text-danger active:bg-danger-soft',
}

/** Shared by buttons and by links that look like buttons. */
export const buttonClass = (variant: ButtonVariant = 'primary') =>
  `flex min-h-13 w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-center text-base font-semibold transition-colors disabled:opacity-50 ${variants[variant]}`
